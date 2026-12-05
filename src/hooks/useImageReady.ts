import { useEffect, useState } from 'react';
import { getLoadedImage, loadImage } from '../lib/images';

export function useImageReady(src: string | undefined): boolean {
  const [ready, setReady] = useState(() => (src ? !!getLoadedImage(src) : false));
  useEffect(() => {
    if (!src) { setReady(false); return; }
    if (getLoadedImage(src)) { setReady(true); return; }
    let alive = true;
    loadImage(src).then((r) => { if (alive) setReady(!!r); });
    return () => { alive = false; };
  }, [src]);
  return ready;
}
