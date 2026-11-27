import { createEnemy } from './entities';
import {
  ENEMY_CATALOG,
  getCampaignStage,
} from './campaignStages';

export const WAVE_DURATION = 30;
export const INITIAL_WAVE_ENEMY_COUNT = 5;
export const ENEMIES_PER_WAVE_INCREMENT = 3;
export const ENEMY_HP_PER_WAVE_MULTIPLIER = 1.1;

export function getWaveConfig(wave, stageId = 'easy') {
  const { waveStats } = getCampaignStage(stageId);
  return {
    count:
      INITIAL_WAVE_ENEMY_COUNT +
      (wave - 1) * ENEMIES_PER_WAVE_INCREMENT,
    maxHp: Math.round(
      waveStats.baseHp * ENEMY_HP_PER_WAVE_MULTIPLIER ** (wave - 1),
    ),
    atk: waveStats.atk,
    speed: waveStats.speed,
  };
}

export function createWaveEnemies(wave, stageId = 'easy') {
  const stage = getCampaignStage(stageId);
  const { count, maxHp, atk, speed } = getWaveConfig(wave, stageId);
  const edges = [
    (index) => ({ x: 0, y: (index * 97) % 600 }),
    (index) => ({ x: 800, y: (index * 131) % 600 }),
    (index) => ({ x: (index * 173) % 800, y: 0 }),
    (index) => ({ x: (index * 211) % 800, y: 600 }),
  ];

  return Array.from({ length: count }, (_, index) => {
    const type = stage.enemyTypes[index % stage.enemyTypes.length];
    return createEnemy({
      id: `wave-${stageId}-${wave}-enemy-${index + 1}`,
      ...edges[index % edges.length](index),
      hp: maxHp,
      maxHp,
      atk,
      speed,
      type,
      name: ENEMY_CATALOG[type].name,
      radius: 10,
    });
  });
}

export function createCampaignBoss(stageId = 'easy') {
  const stage = getCampaignStage(stageId);
  const { name } = ENEMY_CATALOG[stage.bossType];
  const { hp, atk, speed, radius } = stage.bossStats;

  return createEnemy({
    id: `stage-${stageId}-boss`,
    x: 400,
    y: 80,
    hp,
    maxHp: hp,
    atk,
    speed,
    type: stage.bossType,
    name,
    isBoss: true,
    radius,
  });
}
