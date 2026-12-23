import { cp, mkdir, rm, readdir, copyFile, stat } from 'node:fs/promises';
import { createReadStream } from 'node:fs';
import path from 'node:path';

const root = path.resolve(new URL('..', import.meta.url).pathname);
const out = path.join(root, 'www');

async function copyDir(from, to) {
  await mkdir(to, { recursive: true });
  for (const name of await readdir(from)) {
    const src = path.join(from, name);
    const dst = path.join(to, name);
    const s = await stat(src);
    if (s.isDirectory()) await copyDir(src, dst);
    else await copyFile(src, dst);
  }
}

await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });
for (const f of ['index.html', 'preview.html', 'manifest.webmanifest', 'vercel.json']) {
  await copyFile(path.join(root, f), path.join(out, f));
}
for (const d of ['src', 'assets']) {
  await copyDir(path.join(root, d), path.join(out, d));
}
console.log('web build ready → www/');
console.log('next: npx cap sync android   (or npm run apk / npm run aab)');
