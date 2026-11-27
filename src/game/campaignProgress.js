import { CAMPAIGN_STAGES, CAMPAIGN_WAVE_COUNT } from './campaignStages';

export const CAMPAIGN_WINS_TO_UNLOCK = 3;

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
