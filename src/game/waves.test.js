import {
  createCampaignBoss,
  createWaveEnemies,
  ENEMIES_PER_WAVE_INCREMENT,
  getWaveConfig,
  INITIAL_WAVE_ENEMY_COUNT,
} from './waves';

test('starts with five enemies and adds three enemies per wave', () => {
  expect(getWaveConfig(1).count).toBe(INITIAL_WAVE_ENEMY_COUNT);
  expect(getWaveConfig(2).count).toBe(
    INITIAL_WAVE_ENEMY_COUNT + ENEMIES_PER_WAVE_INCREMENT,
  );
  expect(createWaveEnemies(1)).toHaveLength(5);
  expect(createWaveEnemies(2)).toHaveLength(8);
});

test('scales enemy health by ten percent with each wave', () => {
  expect(getWaveConfig(1).maxHp).toBe(50);
  expect(getWaveConfig(2).maxHp).toBe(55);
  expect(getWaveConfig(3).maxHp).toBe(61);
});

test('spawns only the common enemy types registered for each stage', () => {
  expect(new Set(createWaveEnemies(1, 'easy').map(({ type }) => type))).toEqual(
    new Set(['default', 'skeleton']),
  );
  expect(
    new Set(createWaveEnemies(2, 'medium').map(({ type }) => type)),
  ).toEqual(new Set(['goblin']));
  expect(new Set(createWaveEnemies(3, 'hard').map(({ type }) => type))).toEqual(
    new Set(['elf-warrior', 'dwarf']),
  );
});

test('scales wave and boss statistics with the selected difficulty', () => {
  expect(getWaveConfig(1, 'easy').maxHp).toBe(50);
  expect(getWaveConfig(1, 'medium').maxHp).toBe(65);
  expect(getWaveConfig(1, 'hard').maxHp).toBe(80);

  expect(createCampaignBoss('easy')).toMatchObject({
    type: 'satanas',
    isBoss: true,
    name: 'Satanás',
    hp: 360,
  });
  expect(createCampaignBoss('medium')).toMatchObject({
    type: 'stone-brute',
    isBoss: true,
  });
  expect(createCampaignBoss('hard')).toMatchObject({
    type: 'dark-elf',
    isBoss: true,
  });
});

test('spawns wave enemies along the outer edges of the canvas', () => {
  const enemies = createWaveEnemies(1);
  expect(enemies.every((enemy) => enemy.x === 0 || enemy.x === 800 || enemy.y === 0 || enemy.y === 600)).toBe(true);
});
