import { CAMPAIGN_STAGES, CAMPAIGN_WAVE_COUNT } from './campaignStages';

export const CAMPAIGN_WINS_TO_UNLOCK = 3;
export const CAMPAIGN_PROGRESS_STORAGE_KEY = 'hero-campaign-progress';
const CAMPAIGN_PROGRESS_VERSION = 1;
const MAX_STORED_WINS = 1000000;

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function hasExactKeys(value, expectedKeys) {
  return (
    isRecord(value) &&
    Object.keys(value).sort().join(',') === [...expectedKeys].sort().join(',')
  );
}

function getExpectedUnlockedStages(wins, easyWavesCompleted) {
  const unlocked = ['easy'];
  if (wins.easy > 0 && easyWavesCompleted === CAMPAIGN_WAVE_COUNT) {
    unlocked.push('medium');
  }
  if (
    unlocked.includes('medium') &&
    wins.medium >= CAMPAIGN_WINS_TO_UNLOCK
  ) {
    unlocked.push('hard');
  }
  return unlocked;
}

export function validateCampaignProgress(value) {
  if (
    !hasExactKeys(value, [
      'unlockedStageIds',
      'wins',
      'easyWavesCompleted',
      'campaignComplete',
    ]) ||
    !hasExactKeys(value.wins, ['easy', 'medium', 'hard']) ||
    !Array.isArray(value.unlockedStageIds) ||
    !value.unlockedStageIds.every((stageId) =>
      CAMPAIGN_STAGES.some((stage) => stage.id === stageId),
    ) ||
    !Number.isInteger(value.easyWavesCompleted) ||
    value.easyWavesCompleted < 0 ||
    value.easyWavesCompleted > CAMPAIGN_WAVE_COUNT ||
    typeof value.campaignComplete !== 'boolean' ||
    !Object.values(value.wins).every(
      (wins) =>
        Number.isSafeInteger(wins) &&
        wins >= 0 &&
        wins <= MAX_STORED_WINS,
    )
  ) {
    return null;
  }

  const expectedUnlockedStages = getExpectedUnlockedStages(
    value.wins,
    value.easyWavesCompleted,
  );
  const campaignComplete =
    expectedUnlockedStages.includes('hard') &&
    value.wins.hard >= CAMPAIGN_WINS_TO_UNLOCK;
  if (
    (value.wins.easy > 0 &&
      value.easyWavesCompleted !== CAMPAIGN_WAVE_COUNT) ||
    (value.wins.medium > 0 &&
      !expectedUnlockedStages.includes('medium')) ||
    (value.wins.hard > 0 && !expectedUnlockedStages.includes('hard')) ||
    value.unlockedStageIds.length !== expectedUnlockedStages.length ||
    value.unlockedStageIds.some(
      (stageId, index) => stageId !== expectedUnlockedStages[index],
    ) ||
    value.campaignComplete !== campaignComplete
  ) {
    return null;
  }

  return {
    unlockedStageIds: expectedUnlockedStages,
    wins: { ...value.wins },
    easyWavesCompleted: value.easyWavesCompleted,
    campaignComplete,
  };
}

function createInvalidProgressResult(message) {
  return {
    progress: createInitialCampaignProgress(),
    error: message,
  };
}

export function parseCampaignProgress(serialized) {
  if (serialized === null) {
    return { progress: createInitialCampaignProgress(), error: null };
  }

  let stored;
  try {
    stored = JSON.parse(serialized);
  } catch {
    return createInvalidProgressResult(
      'O progresso salvo está corrompido; a campanha foi iniciada com os valores padrão.',
    );
  }

  if (
    !hasExactKeys(stored, ['version', 'progress']) ||
    stored.version !== CAMPAIGN_PROGRESS_VERSION
  ) {
    return createInvalidProgressResult(
      'O progresso salvo não é válido para esta versão; a campanha foi iniciada com os valores padrão.',
    );
  }

  const progress = validateCampaignProgress(stored.progress);
  if (!progress) {
    return createInvalidProgressResult(
      'O progresso salvo contém dados inválidos; a campanha foi iniciada com os valores padrão.',
    );
  }

  return { progress, error: null };
}

function getBrowserStorage() {
  if (typeof window === 'undefined') {
    throw new Error('O armazenamento do navegador não está disponível.');
  }
  return window.localStorage;
}

export function loadCampaignProgress(storage) {
  let targetStorage;
  try {
    targetStorage = storage || getBrowserStorage();
  } catch (error) {
    return createInvalidProgressResult(
      `Não foi possível acessar o armazenamento do navegador: ${error.message}`,
    );
  }

  let serialized;
  try {
    serialized = targetStorage.getItem(CAMPAIGN_PROGRESS_STORAGE_KEY);
  } catch (error) {
    return createInvalidProgressResult(
      `Não foi possível ler o progresso salvo: ${error.message}`,
    );
  }

  return parseCampaignProgress(serialized);
}

export function saveCampaignProgress(progress, storage) {
  const validatedProgress = validateCampaignProgress(progress);
  if (!validatedProgress) {
    throw new Error('O progresso da campanha não passou pela validação.');
  }

  const targetStorage = storage || getBrowserStorage();
  targetStorage.setItem(
    CAMPAIGN_PROGRESS_STORAGE_KEY,
    JSON.stringify({
      version: CAMPAIGN_PROGRESS_VERSION,
      progress: validatedProgress,
    }),
  );
}

export function createInitialCampaignProgress() {
  return {
    unlockedStageIds: ['easy'],
    wins: { easy: 0, medium: 0, hard: 0 },
    easyWavesCompleted: 0,
    campaignComplete: false,
  };
}

export function recordCampaignWaveCompletion(progress, stageId, wave) {
  if (
    stageId !== 'easy' ||
    !Number.isInteger(wave) ||
    wave < 1 ||
    wave > CAMPAIGN_WAVE_COUNT
  ) {
    return progress;
  }

  return {
    ...progress,
    easyWavesCompleted: Math.max(progress.easyWavesCompleted, wave),
  };
}

export function recordCampaignVictory(progress, stageId, completedWaves) {
  if (
    !CAMPAIGN_STAGES.some((stage) => stage.id === stageId) ||
    !progress.unlockedStageIds.includes(stageId) ||
    completedWaves !== CAMPAIGN_WAVE_COUNT
  ) {
    return progress;
  }

  const wins = {
    ...progress.wins,
    [stageId]: progress.wins[stageId] + 1,
  };
  const unlocked = new Set(['easy', ...progress.unlockedStageIds]);

  if (stageId === 'easy') {
    unlocked.add('medium');
  }
  if (stageId === 'medium' && wins.medium >= CAMPAIGN_WINS_TO_UNLOCK) {
    unlocked.add('hard');
  }

  const campaignComplete =
    progress.campaignComplete ||
    (stageId === 'hard' && wins.hard >= CAMPAIGN_WINS_TO_UNLOCK);

  return {
    ...progress,
    unlockedStageIds: CAMPAIGN_STAGES
      .filter(({ id }) => unlocked.has(id))
      .map(({ id }) => id),
    wins,
    easyWavesCompleted:
      stageId === 'easy'
        ? Math.max(progress.easyWavesCompleted, completedWaves)
        : progress.easyWavesCompleted,
    campaignComplete,
  };
}
