/**
 * Button Studio source/build regression gates.
 * Read-only with respect to the plugin and the user's Stream Deck profile.
 * These tests deliberately assert structural contracts, not pixel-perfect art.
 * Pixel comparisons remain a separate visual release gate.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { spawnSync } from 'node:child_process';

const root = resolve('button-studio/src');
const app = readFileSync(resolve(root, 'app.js'), 'utf8');
const html = readFileSync(resolve(root, 'index.template.html'), 'utf8');
const catalog = JSON.parse(readFileSync(resolve(root, 'catalog.json'), 'utf8'));
const manifest = JSON.parse(readFileSync(resolve(root, 'artwork-manifest.json'), 'utf8'));

test('function-first Studio retains catalog and inspector, not a recipes page', () => {
  assert.ok(catalog.length >= 80, 'expected complete function catalog');
  assert.equal(new Set(catalog.map(f => f.id)).size, catalog.length, 'duplicate function IDs');
  assert.match(html, /id="catalogList"/);
  assert.match(html, /id="inspectorBody"/);
  assert.match(html, /id="thresholdEditor"/);
  assert.match(html, /id="simulator"/);
  assert.doesNotMatch(html, /id="recipesPage"/);
});

test('original artwork catalog remains accessible', () => {
  assert.ok(manifest.length >= 823, 'original artwork identities unexpectedly missing');
  assert.match(html, /id="pickerSearch"/);
  assert.match(html, /data-pick="icons"/);
  assert.match(html, /data-pick="buttons"/);
  assert.match(html, /data-pick="uploads"/);
});

test('border selectors preserve thin, caution thick, hollow thick, folder, and fade', () => {
  const styles = [...html.matchAll(/<option value="(none|thin|thick|hollow-thick|folder|fade)">/g)].map(m => m[1]);
  assert.deepEqual(styles, ['none', 'thin', 'thick', 'hollow-thick', 'folder', 'fade']);
  assert.doesNotMatch(html, /<option value="extra-thick">/);
  assert.match(app, /border_thin/);
  assert.match(app, /border_hollow_inner/);
  assert.match(app, /border_folder_back/);
  assert.match(app, /border_folder_foreground/);
});

test('hollow thick exposes two independent frame colors and preserves interior color', () => {
  for (const id of ['hollowExteriorColors', 'hollowInnerColors', 'hollowExteriorHex', 'hollowInnerHex', 'interiorColors']) {
    assert.ok(html.includes('id="' + id + '"'), 'missing color editor: ' + id);
  }
  assert.match(app, /hollowExteriorColor:d\.hollowExteriorColor|d\.hollowExteriorColor/);
  assert.match(app, /coloredImage\(frame\('border_hollow_inner'\),d\.hollowInnerColor\)/);
  assert.match(app, /g\.fillStyle=color\(d\.interiorColor\)/);
  assert.match(app, /borderStyle==='hollow-thick'\?'border_thin'/);
});

test('standalone build embeds all assets and exact font without network access', { timeout: 120_000 }, () => {
  assert.ok(existsSync(resolve(root, 'UAV-OSD-Sans-Mono.ttf')));
  const python = process.platform === 'win32' ? 'python' : 'python3';
  const result = spawnSync(python, [resolve(root, 'build.py')], { encoding: 'utf8', timeout: 115_000 });
  assert.equal(result.status, 0, result.stderr || result.stdout || String(result.error));
  const bundled = readFileSync(resolve('button-studio/release/index.html'), 'utf8');
  for (const marker of ['__CSS__', '__SCRIPT__', '__CATALOG__', '__ASSETS__', '__FONT__']) {
    assert.ok(!bundled.includes(marker), 'unresolved build placeholder: ' + marker);
  }
  assert.match(bundled, /UAV OSD Sans Mono Embedded/);
  assert.match(bundled, /id="catalogList"/);
  assert.match(bundled, /id="preview"/);
  assert.ok(bundled.length > app.length + html.length, 'missing embedded source data');
});
