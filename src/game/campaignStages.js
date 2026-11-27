export const DEFAULT_CAMPAIGN_STAGE_ID = 'easy';
export const CAMPAIGN_WAVE_COUNT = 3;

export const ENEMY_CATALOG = {
  default: {
    name: 'Inimigo padrão',
    spritePath: '/assets/sprites/enemies/inimigo_padrao.png',
  },
  skeleton: {
    name: 'Esqueleto',
    spritePath: '/assets/sprites/enemies/esqueleto_inimigo.png',
  },
  satanas: {
    name: 'Satanás',
    spritePath: '/assets/sprites/enemies/inimigo_satanas.png',
  },
  goblin: {
    name: 'Goblin',
    spritePath: '/assets/sprites/enemies/inimigo_goblin.png',
  },
  'stone-brute': {
    name: 'Brutamontes de Pedra',
    spritePath: '/assets/sprites/enemies/inimigo_brutamontes_pedra.png',
  },
  'elf-warrior': {
    name: 'Elfo guerreiro',
    spritePath: '/assets/sprites/enemies/inimigo_elfo_guerreiro.png',
  },
  dwarf: {
    name: 'Anão',
    spritePath: '/assets/sprites/enemies/inimigo_anao.png',
  },
  'dark-elf': {
    name: 'Elfo negro',
    spritePath: '/assets/sprites/enemies/inimigo_elfo_negro.png',
    directionRows: { down: 0, left: 2, right: 1, up: 3 },
  },
};

export const CAMPAIGN_STAGES = [
  {
    id: 'easy',
    difficulty: 'Fácil',
    arenaName: 'Masmorra',
    mapPath: '/assets/maps/arena_masmorra.jfif',
    enemyTypes: ['default', 'skeleton'],
    bossType: 'satanas',
    waveStats: { baseHp: 50, atk: 8, speed: 45 },
    bossStats: { hp: 360, atk: 10, speed: 30, radius: 20 },
  },
  {
    id: 'medium',
    difficulty: 'Médio',
    arenaName: 'Floresta',
    mapPath: '/assets/maps/arena_floresta.jfif',
    enemyTypes: ['goblin'],
    bossType: 'stone-brute',
    waveStats: { baseHp: 65, atk: 10, speed: 48 },
    bossStats: { hp: 480, atk: 14, speed: 34, radius: 22 },
  },
  {
    id: 'hard',
    difficulty: 'Difícil',
    arenaName: 'Castelo',
    mapPath: '/assets/maps/arena_castelo.jfif',
    enemyTypes: ['elf-warrior', 'dwarf'],
    bossType: 'dark-elf',
    waveStats: { baseHp: 80, atk: 12, speed: 52 },
    bossStats: { hp: 620, atk: 18, speed: 38, radius: 24 },
  },
];

export function getCampaignStage(stageId) {
  const stage = CAMPAIGN_STAGES.find((candidate) => candidate.id === stageId);
  if (!stage) {
    throw new Error(`A dificuldade "${stageId}" não está cadastrada.`);
  }
  return stage;
}

export function getCampaignStageEnemyTypes(stageId) {
  const { enemyTypes, bossType } = getCampaignStage(stageId);
  return [...enemyTypes, bossType];
}
