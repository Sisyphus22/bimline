import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

test('build makes one offline html with the blue palette', () => {
  execSync('node build.mjs', { stdio: 'pipe' });
  const html = readFileSync('App/Bimline.html', 'utf8');
  assert.match(html, /<title>Bimline<\/title>/);
  assert.match(html, /#2878B0/i);
  assert.doesNotMatch(html, /<script[^>]+src=/); // everything inlined
  assert.doesNotMatch(html, /<link[^>]+href=/);
  assert.match(html, /"128"/); // three.js r128 is inside
});
