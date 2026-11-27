import {
  CAMPAIGN_WINS_TO_UNLOCK,
  createInitialCampaignProgress,
  recordCampaignVictory,
  recordCampaignWaveCompletion,
} from './campaignProgress';

test('starts with only the easy stage unlocked and zero progress', () => {
  expect(createInitialCampaignProgress()).toEqual({
    unlockedStageIds: ['easy'],
    wins: { easy: 0, medium: 0, hard: 0 },
    easyWavesCompleted: 0,
    campaignComplete: false,
  });
});

test('tracks the highest completed easy wave without unlocking medium early', () => {
  const initial = createInitialCampaignProgress();
  const firstWave = recordCampaignWaveCompletion(initial, 'easy', 1);
  const thirdWave = recordCampaignWaveCompletion(firstWave, 'easy', 3);

  expect(recordCampaignWaveCompletion(thirdWave, 'easy', 2)).toMatchObject({
    easyWavesCompleted: 3,
    unlockedStageIds: ['easy'],
  });
});

test('unlocks medium only for a valid easy victory after all three waves', () => {
  const initial = createInitialCampaignProgress();

  expect(recordCampaignVictory(initial, 'easy', 2)).toBe(initial);
  expect(recordCampaignVictory(initial, 'medium', 3)).toBe(initial);
  const victory = recordCampaignVictory(initial, 'easy', 3);

  expect(victory.unlockedStageIds).toEqual(['easy', 'medium']);
  expect(victory.wins).toEqual({ easy: 1, medium: 0, hard: 0 });
  expect(victory.easyWavesCompleted).toBe(3);
});

test('unlocks hard after three complete medium victories', () => {
  let progress = recordCampaignVictory(
    createInitialCampaignProgress(),
    'easy',
    3,
  );

  for (let win = 1; win < CAMPAIGN_WINS_TO_UNLOCK; win += 1) {
    progress = recordCampaignVictory(progress, 'medium', 3);
    expect(progress.unlockedStageIds).toEqual(['easy', 'medium']);
  }
  progress = recordCampaignVictory(progress, 'medium', 3);

  expect(progress.unlockedStageIds).toEqual(['easy', 'medium', 'hard']);
  expect(progress.wins.medium).toBe(3);
});

test('marks the campaign complete after three hard victories', () => {
  let progress = recordCampaignVictory(
    createInitialCampaignProgress(),
    'easy',
    3,
  );
  progress = {
    ...progress,
    unlockedStageIds: ['easy', 'medium', 'hard'],
    wins: { ...progress.wins, medium: 3 },
  };

  for (let win = 1; win <= CAMPAIGN_WINS_TO_UNLOCK; win += 1) {
    progress = recordCampaignVictory(progress, 'hard', 3);
  }

  expect(progress.wins.hard).toBe(3);
  expect(progress.campaignComplete).toBe(true);
});

test('ignores unknown stages and incomplete-wave victories', () => {
  const initial = createInitialCampaignProgress();

  expect(recordCampaignVictory(initial, 'unknown', 3)).toBe(initial);
  expect(recordCampaignVictory(initial, 'easy', 1)).toBe(initial);
  expect(recordCampaignWaveCompletion(initial, 'medium', 3)).toBe(initial);
});
