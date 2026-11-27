import {
  CAMPAIGN_STAGES,
  ENEMY_CATALOG,
  getCampaignStage,
  getCampaignStageEnemyTypes,
} from './campaignStages';
import { getGameAssetPaths } from './assets';

test.each([
  [
    'easy',
    '/assets/maps/arena_masmorra.jfif',
    ['default', 'skeleton'],
    'satanas',
  ],
  [
    'medium',
    '/assets/maps/arena_floresta.jfif',
    ['goblin'],
    'stone-brute',
  ],
  [
    'hard',
    '/assets/maps/arena_castelo.jfif',
    ['elf-warrior', 'dwarf'],
    'dark-elf',
  ],
])(
  'registers the exclusive arena and enemies for %s',
  (id, mapPath, enemyTypes, bossType) => {
    const stage = getCampaignStage(id);

    expect(stage.mapPath).toBe(mapPath);
    expect(stage.enemyTypes).toEqual(enemyTypes);
    expect(stage.bossType).toBe(bossType);
    expect(getCampaignStageEnemyTypes(id)).toEqual([...enemyTypes, bossType]);
    expect(stage.waveStats.baseHp).toBeGreaterThan(0);
    expect(stage.bossStats.hp).toBeGreaterThan(stage.waveStats.baseHp);
  },
);

test('loads only the registered enemy sprites for each selected stage', () => {
  CAMPAIGN_STAGES.forEach(({ id }) => {
    const paths = getGameAssetPaths(id);
    const expectedTypes = getCampaignStageEnemyTypes(id).filter(
      (type) => type !== 'skeleton',
    );

    expect(Object.keys(paths.enemySprites).sort()).toEqual(
      expectedTypes.sort(),
    );
  });
});

test('registers sprite paths for every configured enemy and boss', () => {
  CAMPAIGN_STAGES.forEach(({ id }) => {
    getCampaignStageEnemyTypes(id).forEach((type) => {
      expect(ENEMY_CATALOG[type].spritePath).toMatch(
        /^\/assets\/sprites\/enemies\/.+\.jfif$/,
      );
    });
  });
});

test('rejects unknown difficulty identifiers', () => {
  expect(() => getCampaignStage('unknown')).toThrow(
    'A dificuldade "unknown" não está cadastrada.',
  );
});
