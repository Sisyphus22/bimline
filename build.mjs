// Builds App/Bimline.html: one offline file with the styles, the vendored libraries and the
// bundled app inlined, so it runs from disk, in a browser, or inside the desktop app.
import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const result = await build({
  entryPoints: ['src/app.js'],
  bundle: true,
  format: 'iife',
  minify: true,
  write: false,
  target: 'es2022',
  logLevel: 'silent',
});
const appJs = result.outputFiles[0].text;

const css = readFileSync('src/styles.css', 'utf8');
const vendor = ['vendor/three.min.js', 'vendor/jszip.min.js']
  .map((f) => `<script>${readFileSync(f, 'utf8').replace(/<\/script/gi, '<\\/script')}</script>`)
  .join('\n');

// Function replacers, so "$" sequences inside the code are not treated as patterns.
const html = readFileSync('src/index.html', 'utf8')
  .replace('<!--STYLES-->', () => `<style>${css}</style>`)
  .replace('<!--VENDOR-->', () => vendor)
  .replace('<!--APP-->', () => `<script>${appJs.replace(/<\/script/gi, '<\\/script')}</script>`);

mkdirSync('App', { recursive: true });
writeFileSync('App/Bimline.html', html);
console.log(`App/Bimline.html  ${(html.length / 1024).toFixed(0)} KB`);
