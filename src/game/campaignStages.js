export const DEFAULT_CAMPAIGN_STAGE_ID = 'easy';

export const ENEMY_CATALOG = {
  default: {
    name: 'Inimigo padrão',
    spritePath: '/assets/sprites/enemies/inimigo_padrao.jfif',
  },
  skeleton: {
    name: 'Esqueleto',
    spritePath: '/assets/sprites/enemies/esqueleto_inimigo.jfif',
  },
  satanas: {
    name: 'Satanás',
    spritePath: '/assets/sprites/enemies/inimigo_satanas.jfif',
  },
  goblin: {
    name: 'Goblin',
    spritePath: '/assets/sprites/enemies/inimigo_goblin.jfif',
  },
  'stone-brute': {
    name: 'Brutamontes de Pedra',
    spritePath: '/assets/sprites/enemies/inimigo_brutamontes_pedra.jfif',
  },
  'elf-warrior': {
    name: 'Elfo guerreiro',
    spritePath: '/assets/sprites/enemies/inimigo_elfo_guerreiro.jfif',
  },
  dwarf: {
    name: 'Anão',
    spritePath: '/assets/sprites/enemies/inimigo_anao.jfif',
  },
  'dark-elf': {
    name: 'Elfo negro',
    spritePath: '/assets/sprites/enemies/inimigo_elfo_negro.jfif',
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
  },
  {
    id: 'medium',
    difficulty: 'Médio',
    arenaName: 'Floresta',
    mapPath: '/assets/maps/arena_floresta.jfif',
    enemyTypes: ['goblin'],
    bossType: 'stone-brute',
  },
  {
    id: 'hard',
    difficulty: 'Difícil',
    arenaName: 'Castelo',
    mapPath: '/assets/maps/arena_castelo.jfif',
    enemyTypes: ['elf-warrior', 'dwarf'],
    bossType: 'dark-elf',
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
