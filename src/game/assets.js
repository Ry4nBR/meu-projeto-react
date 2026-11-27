import {
  DEFAULT_CAMPAIGN_STAGE_ID,
  ENEMY_CATALOG,
  getCampaignStage,
  getCampaignStageEnemyTypes,
} from './campaignStages';

const CHECKER_SQUARE_SIZE = 20.5;

const BASE_ASSET_PATHS = {
  warrior: '/assets/sprites/heroes/guerreiro_lider.jfif',
  iceWitch: '/assets/sprites/heroes/bruxa_de_gelo.jfif',
  druid: '/assets/sprites/heroes/druida.jfif',
  windMage: '/assets/sprites/heroes/mago_vento.jfif',
  necromancer: '/assets/sprites/heroes/necromante.jfif',
  goldenPaladin: '/assets/sprites/heroes/paladino_dourado.jfif',
  skeleton: ENEMY_CATALOG.skeleton.spritePath,
};

export function getGameAssetPaths(stageId = DEFAULT_CAMPAIGN_STAGE_ID) {
  const stage = getCampaignStage(stageId);
  const enemyTypes = getCampaignStageEnemyTypes(stageId).filter(
    (type) => type !== 'skeleton',
  );

  return {
    ...BASE_ASSET_PATHS,
    background: stage.mapPath,
    enemySprites: Object.fromEntries(
      enemyTypes.map((type) => [type, ENEMY_CATALOG[type].spritePath]),
    ),
  };
}

function isNearColor(r, g, b, expected, tolerance) {
  return (
    Math.abs(r - expected[0]) <= tolerance &&
    Math.abs(g - expected[1]) <= tolerance &&
    Math.abs(b - expected[2]) <= tolerance
  );
}

function distanceToGridLine(position, squareSize) {
  const remainder = position % squareSize;
  return Math.min(remainder, squareSize - remainder);
}

function getAverageColor(data, width, x, y, sampleSize) {
  let red = 0;
  let green = 0;
  let blue = 0;
  const sampleCount = sampleSize * sampleSize;

  for (let sampleY = y; sampleY < y + sampleSize; sampleY += 1) {
    for (let sampleX = x; sampleX < x + sampleSize; sampleX += 1) {
      const offset = (sampleY * width + sampleX) * 4;
      red += data[offset];
      green += data[offset + 1];
      blue += data[offset + 2];
    }
  }

  return [
    red / sampleCount,
    green / sampleCount,
    blue / sampleCount,
  ];
}

function getFrameBackgroundColors(
  data,
  width,
  frameX,
  frameY,
  frameWidth,
  frameHeight,
  squareSize,
) {
  const sampleSize = Math.max(
    1,
    Math.min(8, Math.floor(frameWidth / 16), Math.floor(frameHeight / 16)),
  );
  const firstX = Math.min(4, frameWidth - sampleSize);
  const alternateX = Math.min(
    Math.ceil(squareSize + 4),
    frameWidth - sampleSize,
  );
  const sampleY = Math.min(4, frameHeight - sampleSize);
  const firstColor = getAverageColor(
    data,
    width,
    frameX + firstX,
    frameY + sampleY,
    sampleSize,
  );
  const alternateColor = getAverageColor(
    data,
    width,
    frameX + alternateX,
    frameY + sampleY,
    sampleSize,
  );
  const firstIsDark =
    firstColor[0] + firstColor[1] + firstColor[2] <=
    alternateColor[0] + alternateColor[1] + alternateColor[2];

  return {
    darkColor: firstIsDark ? firstColor : alternateColor,
    lightColor: firstIsDark ? alternateColor : firstColor,
  };
}

export function removeCheckerboardBackground(
  imageData,
  width,
  height,
  squareSize = CHECKER_SQUARE_SIZE,
  columns = 4,
  rows = 4,
) {
  const { data } = imageData;
  const frameWidth = width / columns;
  const frameHeight = height / rows;

  for (let row = 0; row < rows; row += 1) {
    const frameY = Math.floor(row * frameHeight);
    const frameBottom = Math.floor((row + 1) * frameHeight);
    for (let column = 0; column < columns; column += 1) {
      const frameX = Math.floor(column * frameWidth);
      const frameRight = Math.floor((column + 1) * frameWidth);
      const colors = getFrameBackgroundColors(
        data,
        width,
        frameX,
        frameY,
        frameRight - frameX,
        frameBottom - frameY,
        squareSize,
      );

      for (let y = frameY; y < frameBottom; y += 1) {
        for (let x = frameX; x < frameRight; x += 1) {
          const offset = (y * width + x) * 4;
          const r = data[offset];
          const g = data[offset + 1];
          const b = data[offset + 2];
          const isCheckerPixel =
            isNearColor(r, g, b, colors.darkColor, 34) ||
            isNearColor(r, g, b, colors.lightColor, 34) ||
            ((distanceToGridLine(x, squareSize) <= 1 ||
              distanceToGridLine(y, squareSize) <= 1) &&
              Math.abs(r - g) <= 20 &&
              Math.abs(g - b) <= 20 &&
              (r + g + b) / 3 >=
                (colors.darkColor[0] +
                  colors.darkColor[1] +
                  colors.darkColor[2]) /
                  3 -
                  12 &&
              (r + g + b) / 3 <=
                (colors.lightColor[0] +
                  colors.lightColor[1] +
                  colors.lightColor[2]) /
                  3 +
                  12);

          if (isCheckerPixel) {
            data[offset + 3] = 0;
          }
        }
      }
    }
  }

  return imageData;
}

function prepareSpriteSheet(image) {
  const canvas = document.createElement('canvas');
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;

  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) {
    throw new Error('Não foi possível preparar uma spritesheet no Canvas.');
  }

  context.drawImage(image, 0, 0);
  const imageData = context.getImageData(0, 0, canvas.width, canvas.height);
  context.putImageData(
    removeCheckerboardBackground(
      imageData,
      canvas.width,
      canvas.height,
      CHECKER_SQUARE_SIZE,
      4,
      4,
    ),
    0,
    0,
  );

  return canvas;
}

function getAssetUrl(path) {
  const publicUrl = process.env.PUBLIC_URL || '';
  const normalizedPublicUrl = publicUrl.endsWith('/')
    ? publicUrl.slice(0, -1)
    : publicUrl;
  return `${normalizedPublicUrl}${path}`;
}

function loadImage(path) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => {
      reject(new Error(`Não foi possível carregar a imagem ${path}.`));
    };
    image.src = getAssetUrl(path);
  });
}

export async function loadGameAssets(stageId = DEFAULT_CAMPAIGN_STAGE_ID) {
  const stage = getCampaignStage(stageId);
  const { enemySprites, ...baseAssetPaths } = getGameAssetPaths(stageId);
  const assetEntries = [
    ...Object.entries(baseAssetPaths),
    ...Object.entries(enemySprites).map(([type, path]) => [
      `enemy:${type}`,
      path,
    ]),
  ];
  const results = await Promise.all(
    assetEntries.map(async ([name, path]) => {
      try {
        const image = await loadImage(path);
        return {
          name,
          asset:
            name === 'background' || path.toLowerCase().endsWith('.png')
              ? image
              : prepareSpriteSheet(image),
          error: null,
        };
      } catch (error) {
        return { name, asset: null, error };
      }
    }),
  );

  const assets = results.reduce(
    (loadedAssets, result) => {
      if (result.asset) {
        if (result.name.startsWith('enemy:')) {
          loadedAssets.enemySprites[result.name.slice('enemy:'.length)] =
            result.asset;
        } else {
          loadedAssets[result.name] = result.asset;
        }
      }
      return loadedAssets;
    },
    { enemySprites: {} },
  );
  assets.enemySprites.skeleton = assets.skeleton;
  assets.enemy = assets.enemySprites[stage.enemyTypes[0]] || assets.skeleton;

  return {
    assets,
    errors: results
      .filter((result) => result.error)
      .map(({ error }) => error.message),
  };
}
