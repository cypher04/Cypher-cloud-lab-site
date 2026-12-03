import { test } from 'node:test';
import assert from 'node:assert/strict';
import { imageSize } from '../src/lib/portfolio/image-size.ts';

const enc = (s: string) => new TextEncoder().encode(s);

test('SVG size from width/height, else viewBox', () => {
  assert.deepEqual(imageSize(enc('<svg xmlns="http://www.w3.org/2000/svg" width="800" height="450px">'), 'svg'), { width: 800, height: 450 });
  assert.deepEqual(imageSize(enc('<?xml version="1.0"?><svg viewBox="0 0 1200 675" width="100%">'), 'svg'), { width: 1200, height: 675 });
  assert.equal(imageSize(enc('<svg width="100%">'), 'svg'), null);
});

test('PNG size from the IHDR chunk', () => {
  const b = new Uint8Array(24);
  b.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const v = new DataView(b.buffer);
  v.setUint32(16, 1600);
  v.setUint32(20, 900);
  assert.deepEqual(imageSize(b, 'png'), { width: 1600, height: 900 });
  assert.equal(imageSize(new Uint8Array(24), 'png'), null);
});

test('WebP (VP8X) size', () => {
  const b = new Uint8Array(30);
  b.set(enc('RIFF'), 0);
  b.set(enc('WEBPVP8X'), 8);
  const w = 1599, h = 899; // stored minus one, 24-bit little endian
  b.set([w & 0xff, (w >> 8) & 0xff, w >> 16, h & 0xff, (h >> 8) & 0xff, h >> 16], 24);
  assert.deepEqual(imageSize(b, 'webp'), { width: 1600, height: 900 });
});
