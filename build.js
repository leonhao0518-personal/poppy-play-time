import { build } from 'esbuild';
import { mkdir, copyFile, readFile, writeFile } from 'node:fs/promises';
const out = process.argv.includes('--test') ? 'test-results/build' : 'dist';
await mkdir(out, { recursive: true });
for (const file of [
  'index.html',
  'art/noon.webp',
  'src/style.css',
  'src/console.css',
  'src/field.css',
  'src/touch.css',
  'art/tape0.mp3',
  'art/tape1.mp3',
  'art/tape2.mp3',
])
  await copyFile(file, out + '/' + file.split('/').at(-1));
for (const [family, weight] of [
  ['barlow-condensed', 600],
  ['barlow-condensed', 700],
  ['anton', 400],
  ['ibm-plex-mono', 500],
]) {
  await copyFile(
    'node_modules/@fontsource/' + family + '/files/' + family + '-latin-' + weight + '-normal.woff2',
    out + '/' + family + weight + '.woff2',
  );
}
await build({
  entryPoints: ['src/main.js'],
  bundle: true,
  target: 'es2022',
  minify: true,
  outfile: out + '/game.js',
  define: { __TEST__: process.argv.includes('--test') ? 'true' : 'false' },
});

const notices = await Promise.all(
  ['three', '@fontsource/anton', '@fontsource/barlow-condensed', '@fontsource/ibm-plex-mono'].map(
    async (name) => name + '\n' + (await readFile('node_modules/' + name + '/LICENSE', 'utf8')),
  ),
);
await writeFile(out + '/notices.txt', notices.join('\n\n'));
