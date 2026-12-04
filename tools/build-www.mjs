#!/usr/bin/env node
/**
 * The repo root is the web app, but Capacitor needs a self-contained folder to copy
 * into the native shell. This builds `www/` from the same files the PWA ships —
 * nothing is edited, nothing is duplicated in git (www/ is ignored).
 */
import { cp, mkdir, rm, readdir, stat, readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';

const OUT = 'www';
const FILES = ['index.html', 'life.html', 'manifest.webmanifest', 'sw.js'];
const DIRS = ['css', 'js', 'icons', 'fonts', 'img', 'audio'];

await rm(OUT, { recursive: true, force: true });
await mkdir(OUT, { recursive: true });

for (const f of FILES) {
  if (!existsSync(f)) throw new Error(`missing ${f}`);
  await cp(f, `${OUT}/${f}`);
}
for (const d of DIRS) {
  if (!existsSync(d)) throw new Error(`missing ${d}/`);
  await cp(d, `${OUT}/${d}`, { recursive: true });
}

// a native shell has no service worker need, but keeping sw.js costs nothing and
// keeps behaviour identical when the same files are served from the web build.
const walk = async (dir) => {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const p = `${dir}/${entry.name}`;
    if (entry.isDirectory()) out.push(...(await walk(p)));
    else out.push([p, (await stat(p)).size]);
  }
  return out;
};
// keep the Android shell's version in lock-step with package.json
const pkg = JSON.parse(await readFile('package.json', 'utf8'));
const [maj, min, pat] = pkg.version.split('.').map(Number);
const versionCode = maj * 10000 + min * 100 + pat;
const gradlePath = 'android/app/build.gradle';
if (existsSync(gradlePath)) {
  let gradle = await readFile(gradlePath, 'utf8');
  gradle = gradle
    .replace(/versionCode \d+/, `versionCode ${versionCode}`)
    .replace(/versionName "[^"]*"/, `versionName "${pkg.version}"`);
  await writeFile(gradlePath, gradle);
  console.log(`android version → ${pkg.version} (code ${versionCode})`);
}

const files = await walk(OUT);
const bytes = files.reduce((n, [, size]) => n + size, 0);
console.log(`www/ built — ${files.length} files, ${(bytes / 1024).toFixed(0)} KB`);
