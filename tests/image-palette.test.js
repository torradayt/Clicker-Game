import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createImagePalette, indexImageFrame } from '../src/image-palette.js';
import { GIFEncoder } from 'gifenc';

test('image frames share stable colors and keep transparent pixels', () => {
  const source = new Uint8Array([255, 0, 0, 255, 0, 0, 255, 255, 0, 0, 0, 0]);
  const colors = createImagePalette(source);
  const first = indexImageFrame(source, colors);
  const second = indexImageFrame(new Uint8Array([0, 0, 0, 0, 255, 0, 0, 255, 0, 0, 255, 255]), colors);
  assert.equal(first[0], second[1]);
  assert.equal(first[1], second[2]);
  assert.notEqual(first[0], first[1]);
  assert.equal(first[2], 0);
  assert.equal(second[0], 0);
  const gif = GIFEncoder();
  gif.writeFrame(first, 3, 1, { palette: [[0, 0, 0], ...colors], transparent: true, dispose: 2 });
  gif.writeFrame(second, 3, 1, { transparent: true, dispose: 2 });
  gif.finish();
  assert.equal(Buffer.from(gif.bytes()).subarray(0, 6).toString(), 'GIF89a');
});

test('fully transparent images have a usable palette', () => {
  assert.deepEqual(createImagePalette(new Uint8Array(8)), [[0, 0, 0]]);
});
