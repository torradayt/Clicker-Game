/* Small sample collage images generated at load. */
import { artBotanical, artCity, artCoast, artDrape, artVinyl } from './art';
import { BUILTIN_IMAGES } from '../assets/images';

export interface SampleImage { id: string; name: string; src: string; w: number; h: number }

let cache: SampleImage[] | null = null;

export function sampleImages(): SampleImage[] {
  if (cache) return cache;
  const mk = (id: string, name: string, src: string): SampleImage => {
    const probe = new Image();
    probe.src = src;
    return { id, name, src, w: probe.width || 800, h: probe.height || 900 };
  };
  cache = [
    mk('coast', 'Coastline', artCoast()),
    mk('city', 'Dusk Skyline', artCity()),
    mk('botanical', 'Botanical', artBotanical()),
    mk('drape', 'Drape', artDrape()),
    mk('vinyl', 'Sleeve', artVinyl()),
    ...BUILTIN_IMAGES.slice(0, 8).map((b, i) => mk(`builtin-${b.id}`, b.name, b.make())),
  ];
  return cache;
}
