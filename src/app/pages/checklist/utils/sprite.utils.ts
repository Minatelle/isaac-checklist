import spriteMap from '../sprite-map.json';

interface SpriteSheet {
  url: string;
  width: number;
  height: number;
  icons: Record<string, number[] | undefined>;
}

export interface SpriteStyle {
  image: string;
  size: string;
  position: string;
  aspectRatio: string;
}

const SHEETS: Record<string, SpriteSheet[]> = spriteMap;

export function getSpriteStyle(folder: string, icon: string): SpriteStyle | null {
  const sheet = SHEETS[folder]?.find(s => icon in s.icons);
  if (!sheet) {
    return null;
  }

  const [x, y, width, height] = sheet.icons[icon]!;
  // Percentages keep the crop correct at any displayed size.
  const offset = (start: number, size: number, total: number) =>
    total === size ? 0 : (start / (total - size)) * 100;

  return {
    image: `url("${sheet.url}")`,
    size: `${(sheet.width / width) * 100}% ${(sheet.height / height) * 100}%`,
    position: `${offset(x, width, sheet.width)}% ${offset(y, height, sheet.height)}%`,
    aspectRatio: `${width} / ${height}`
  };
}
