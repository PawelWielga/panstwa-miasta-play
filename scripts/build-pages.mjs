import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

// The supplied production artifact replaces only the root. Without it, build
// the TypeScript client from main as before. DEV keeps its own artifact.
const root = resolve(import.meta.dirname, '..');
const output = join(root, 'dist-pages');
const base = `/${(process.env.VITE_BASE_PATH || 'panstwa-miasta-play').replace(/^\/+|\/+$/g, '')}/`.replace('//', '/');
const onlineStatusFile = 'online-service-status.json';

function run(command, args, cwd = root, env = process.env) {
  const result = spawnSync(command, args, { cwd, env, stdio: 'inherit' });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`${command} failed (${result.status}).`);
}

function gitOutput(args) {
  const result = spawnSync('git', args, { cwd: root, encoding: 'utf8' });
  if (result.status !== 0) throw new Error(result.stderr || 'Git command failed.');
  return result.stdout.trim();
}

function artifactFiles(directory, prefix = '') {
  const files = [];
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const relative = prefix + entry.name;
    if (entry.isDirectory()) {
      files.push(...artifactFiles(join(directory, entry.name), relative + '/'));
    } else if (entry.isFile()) {
      files.push(relative);
    } else {
      throw new Error('Production artifact contains a non-file entry: ' + relative);
    }
  }
  return files;
}

function parseOnlineServiceStatus(bytes) {
  if (bytes.length > 4096) {
    throw new Error('Production online service status exceeds the Android size limit.');
  }
  const status = JSON.parse(bytes.toString('utf8'));
  if (status?.schemaVersion !== 1 || typeof status.onlineAvailable !== 'boolean'
    || Object.keys(status).length !== 2) {
    throw new Error('Invalid production online service status.');
  }
  return status;
}

function verifyFlutterProduction(directory, expectedOnlineAvailability) {
  const source = JSON.parse(readFileSync(join(directory, 'source.json'), 'utf8'));
  if (source.repository !== 'PawelWielga/panstwa-miasta'
    || !/^[a-f0-9]{40}$/.test(source.sha)
    || source.entrypoint !== 'lib/main_web.dart'
    || source.environment !== 'production') {
    throw new Error('Invalid Flutter production source metadata.');
  }
  const html = readFileSync(join(directory, 'index.html'), 'utf8');
  const bases = [...html.matchAll(/<base\s+href="([^"]+)"/g)];
  if (bases.length !== 1 || bases[0][1] !== base || !html.includes('flutter_bootstrap.js')) {
    throw new Error('Flutter production build has the wrong base href or entrypoint.');
  }
  const status = parseOnlineServiceStatus(readFileSync(join(directory, onlineStatusFile)));
  if (status.onlineAvailable !== expectedOnlineAvailability) {
    throw new Error('Flutter production and TypeScript rollback must use the same online service status.');
  }
  const manifest = JSON.parse(readFileSync(join(directory, 'artifact-manifest.json'), 'utf8'));
  if (manifest.version !== 1
    || !['repository', 'sha', 'entrypoint', 'environment']
      .every((key) => manifest.source?.[key] === source[key])) {
    throw new Error('Production manifest source does not match the candidate.');
  }
  const files = artifactFiles(directory).filter((file) => file !== 'artifact-manifest.json');
  if (['dev', '.nojekyll', 'deployment.json'].some((entry) => existsSync(join(directory, entry)))
    || files.length !== Object.keys(manifest.files).length
    || !['index.html', 'flutter_bootstrap.js', 'main.dart.js', 'source.json', onlineStatusFile]
      .every((file) => files.includes(file) && manifest.files[file]?.size > 0)) {
    throw new Error('Production artifact contains an unexpected set of files.');
  }
  for (const file of files) {
    const contents = readFileSync(join(directory, file));
    const recorded = manifest.files[file];
    if (recorded?.size !== contents.length || recorded.sha256 !== createHash('sha256').update(contents).digest('hex')) {
      throw new Error('Production artifact hash mismatch: ' + file);
    }
  }
  return source;
}

function buildTypeScriptProduction(directory, mainSha) {
  const archive = join(temporary, 'main.tar');
  mkdirSync(directory);
  run('git', ['archive', '--format=tar', '--output=' + archive, mainSha]);
  if (process.platform === 'win32') {
    // main has case-sensitive source names. Build it on Linux.
    run('docker', [
      'run', '--rm', '--mount', 'type=bind,source=' + temporary + ',target=/input',
      '--env', 'VITE_BASE_PATH=' + base, 'node:22-bookworm-slim',
      'sh', '-c', 'mkdir /source && tar -xf /input/main.tar -C /source && cd /source && npm ci && npm run build && cp -r dist /input/main/dist',
    ]);
  } else {
    run('tar', ['-xf', archive, '-C', directory]);
    run(process.execPath, [npmCli, 'ci'], directory);
    run(process.execPath, [npmCli, 'run', 'build'], directory, { ...process.env, VITE_BASE_PATH: base });
  }
  return join(directory, 'dist');
}

// npm supplies its CLI path, avoiding shell-specific invocation on Windows.
const npmCli = process.env.npm_execpath;
if (!npmCli) throw new Error('Run this script with npm run build:pages.');
if (gitOutput(['branch', '--show-current']) !== 'dev') {
  throw new Error('Run build:pages from the dev branch.');
}

const temporary = mkdtempSync(join(tmpdir(), 'panstwa-miasta-pages-'));
try {
  const mainSha = gitOutput(['rev-parse', 'origin/main']);
  const devSha = gitOutput(['rev-parse', 'HEAD']);
  const devDirty = gitOutput(['status', '--porcelain', '--untracked-files=normal']) !== '';
  const onlineStatusBytes = readFileSync(join(root, onlineStatusFile));
  const { onlineAvailable } = parseOnlineServiceStatus(onlineStatusBytes);
  const flutterProduction = join(root, 'flutter-production');
  const flutterProductionSource = existsSync(flutterProduction)
    ? verifyFlutterProduction(flutterProduction, onlineAvailable)
    : null;
  const production = flutterProductionSource
    ? flutterProduction
    : buildTypeScriptProduction(join(temporary, 'main'), mainSha);
  const flutterDev = join(root, 'flutter-dev');
  let flutterDevSource = null;
  if (existsSync(flutterDev)) {
    flutterDevSource = JSON.parse(readFileSync(join(flutterDev, 'source.json'), 'utf8'));
    if (flutterDevSource.repository !== 'PawelWielga/panstwa-miasta'
      || !/^[a-f0-9]{40}$/.test(flutterDevSource.sha)
      || flutterDevSource.environment !== 'dev') {
      throw new Error('Invalid Flutter DEV source metadata.');
    }
    const html = readFileSync(join(flutterDev, 'index.html'), 'utf8');
    if (!html.includes(`href="${base}dev/"`)
      || !existsSync(join(flutterDev, 'flutter_bootstrap.js'))
      || !existsSync(join(flutterDev, 'main.dart.js'))) {
      throw new Error('Flutter DEV build is missing files or has the wrong base href.');
    }
  } else {
    run(process.execPath, [npmCli, 'ci']);
    run(process.execPath, [npmCli, 'run', 'build'], root, { ...process.env, VITE_BASE_PATH: `${base}dev/` });
  }

  rmSync(output, { recursive: true, force: true });
  cpSync(production, output, { recursive: true });
  if (!flutterProductionSource) {
    writeFileSync(join(output, onlineStatusFile), onlineStatusBytes);
  }
  cpSync(flutterDevSource ? flutterDev : join(root, 'dist'), join(output, 'dev'), { recursive: true });
  writeFileSync(join(output, '.nojekyll'), '');
  writeFileSync(join(output, 'deployment.json'), `${JSON.stringify({ main: mainSha, dev: devSha, devDirty, flutterDevSource, flutterProductionSource }, null, 2)}\n`);
  console.log(`Pages bundle ready: ${output}\nProduction: ${base}\nPreview: ${base}dev/`);
} finally {
  rmSync(temporary, { recursive: true, force: true });
}
