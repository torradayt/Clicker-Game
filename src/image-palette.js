import { quantize, applyPalette } from 'gifenc';

// A single palette for the entire animation prevents colors from flickering as
// resampling and the amount of transparent background change from frame to frame.
export function createImagePalette(rgba) {
  const opaque = new Uint8Array(rgba.length);
  let length = 0;
  for (let i = 0; i < rgba.length; i += 4) {
    if (rgba[i + 3] < 128) continue;
    opaque[length++] = rgba[i];
    opaque[length++] = rgba[i + 1];
    opaque[length++] = rgba[i + 2];
    opaque[length++] = 255;
  }
  return length ? quantize(opaque.subarray(0, length), 255) : [[0, 0, 0]];
}

export function indexImageFrame(rgba, colors) {
  const mapped = applyPalette(rgba, colors);
  const indexed = new Uint8Array(mapped.length);
  for (let i = 0; i < indexed.length; i++) {
    indexed[i] = rgba[i * 4 + 3] >= 128 ? mapped[i] + 1 : 0;
  }
  return indexed;
}
