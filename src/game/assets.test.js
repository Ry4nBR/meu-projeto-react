import { getGameAssetPaths, removeCheckerboardBackground } from './assets';

test('uses the selected stage map and enemy sprite paths', () => {
  const paths = getGameAssetPaths('medium');

  expect(paths.background).toBe('/assets/maps/arena_floresta.jfif');
  expect(paths.enemySprites).toEqual({
    goblin: '/assets/sprites/enemies/inimigo_goblin.jfif',
    'stone-brute': '/assets/sprites/enemies/inimigo_brutamontes_pedra.jfif',
  });
});

test('removes checkerboard pixels while preserving sprite colors', () => {
  const imageData = { data: new Uint8ClampedArray(8 * 8 * 4) };
  for (let y = 0; y < 8; y += 1) {
    for (let x = 0; x < 8; x += 1) {
      const offset = (y * 8 + x) * 4;
      const color = (x + y) % 2 === 0 ? 0 : 153;
      imageData.data[offset] = color;
      imageData.data[offset + 1] = color;
      imageData.data[offset + 2] = color;
      imageData.data[offset + 3] = 255;
    }
  }
  const spriteOffset = (2 * 8 + 3) * 4;
  imageData.data[spriteOffset] = 220;
  imageData.data[spriteOffset + 1] = 30;
  imageData.data[spriteOffset + 2] = 30;

  removeCheckerboardBackground(imageData, 8, 8, 1, 1, 1);

  expect(imageData.data[3]).toBe(0);
  expect(imageData.data[spriteOffset + 3]).toBe(255);
});

test('detects separate checkerboard colors for each sprite sheet frame', () => {
  const width = 16;
  const height = 8;
  const imageData = { data: new Uint8ClampedArray(width * height * 4) };

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const offset = (y * width + x) * 4;
      const frame = x < width / 2 ? 0 : 1;
      const dark = frame === 0 ? 0 : 80;
      const light = frame === 0 ? 153 : 210;
      const color = (x + y) % 2 === 0 ? dark : light;
      imageData.data[offset] = color;
      imageData.data[offset + 1] = color;
      imageData.data[offset + 2] = color;
      imageData.data[offset + 3] = 255;
    }
  }

  const spriteOffset = (2 * width + 14) * 4;
  imageData.data[spriteOffset] = 220;
  imageData.data[spriteOffset + 1] = 30;
  imageData.data[spriteOffset + 2] = 30;

  removeCheckerboardBackground(imageData, width, height, 1, 2, 1);

  expect(imageData.data[3]).toBe(0);
  expect(imageData.data[(width + 8) * 4 + 3]).toBe(0);
  expect(imageData.data[spriteOffset + 3]).toBe(255);
});
