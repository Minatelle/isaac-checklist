import { readdirSync } from 'node:fs';

import challengesData from '../checklist-challenges-data.json';
import regularData from '../checklist-data.json';
import taintedData from '../checklist-tainted-data.json';
import { ChecklistData } from '../models/checklist.model';
import spriteMap from '../sprite-map.json';
import { getChallengeDlcBadgeIcon, getChallengeDlc } from './checklist.utils';
import { getSpriteStyle } from './sprite.utils';

describe('sprite.utils', () => {
  it('crops an icon out of its sheet', () => {
    const [sheet] = spriteMap.marks;
    const [name, [x, y, width, height]] = Object.entries(sheet.icons)[1];
    const style = getSpriteStyle('marks', name)!;
    const [px, py] = style.position.split(' ').map(parseFloat);

    expect(style.image).toBe(`url("${sheet.url}")`);
    expect((px / 100) * (sheet.width - width)).toBeCloseTo(x);
    expect((py / 100) * (sheet.height - height)).toBeCloseTo(y);
  });

  it('returns null for unknown icons', () => {
    expect(getSpriteStyle('marks', 'nope')).toBeNull();
    expect(getSpriteStyle('nope', 'nope')).toBeNull();
  });

  it('has every icon on disk in the map (run `npm run sprites` if this fails)', () => {
    const folders = readdirSync('src/icons', { withFileTypes: true }).filter(e => e.isDirectory());
    for (const { name: folder } of folders) {
      const onDisk = readdirSync(`src/icons/${folder}`)
        .filter(f => f.endsWith('.webp'))
        .map(f => f.replace('.webp', ''));
      const mapped = spriteMap[folder as keyof typeof spriteMap].flatMap(s => Object.keys(s.icons));
      expect(mapped.sort()).toEqual(onDisk.sort());
    }
  });

  it('serves each tab from a single achievement sheet', () => {
    for (const data of [regularData, taintedData, challengesData] as ChecklistData[]) {
      const sheets = data.achievements.flatMap(a =>
        a.unlocks.filter(u => u.icon).map(u => getSpriteStyle('achievements', u.icon!)!.image)
      );
      expect(new Set(sheets).size).toBe(1);
    }
  });

  it('has every icon referenced by the checklist data', () => {
    const missing: string[] = [];
    const check = (folder: string, icon: string | null | undefined) => {
      if (icon && !getSpriteStyle(folder, icon)) {
        missing.push(`${folder}/${icon}`);
      }
    };

    for (const data of [regularData, taintedData, challengesData] as ChecklistData[]) {
      data.characters.forEach(c => check('characters', c.icon));
      for (const achievement of data.achievements) {
        // The challenges tab never renders completion marks.
        if (data !== challengesData) {
          check('marks', achievement.icon.normal);
          check('marks', achievement.icon.hard);
        }
        for (const unlock of achievement.unlocks) {
          check('achievements', unlock.icon);
          check('quality', unlock.tier?.toString());
        }
      }
    }
    challengesData.achievements.forEach(a =>
      check('dlc', getChallengeDlcBadgeIcon(getChallengeDlc(a.name)))
    );

    expect(missing).toEqual([]);
  });
});
