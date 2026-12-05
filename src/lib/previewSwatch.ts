import { getTextureTile } from './textures';

export function makePatternUrl(id: string | null): string | null {
  if (!id) return null;
  try {
    const tile = getTextureTile(id);
    return tile ? tile.toDataURL('image/png') : null;
  } catch {
    return null;
  }
}
