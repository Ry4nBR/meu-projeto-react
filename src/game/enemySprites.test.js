import fs from 'fs';
import path from 'path';
import { ENEMY_CATALOG } from './campaignStages';

const PNG_SIGNATURE = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

test.each(Object.values(ENEMY_CATALOG))(
  'stores each enemy as a 1024x1024 RGBA PNG spritesheet',
  (enemy) => {
    const imagePath = path.join(
      process.cwd(),
      'public',
      'assets',
      'sprites',
      'enemies',
      path.basename(enemy.spritePath),
    );
    const image = fs.readFileSync(imagePath);

    expect(image.subarray(0, 8)).toEqual(PNG_SIGNATURE);
    expect(image.toString('ascii', 12, 16)).toBe('IHDR');
    expect(image.readUInt32BE(16)).toBe(1024);
    expect(image.readUInt32BE(20)).toBe(1024);
    expect(image[25]).toBe(6);
  },
);
