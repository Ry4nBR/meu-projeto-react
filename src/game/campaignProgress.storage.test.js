import {
  CAMPAIGN_PROGRESS_STORAGE_KEY,
  createInitialCampaignProgress,
  loadCampaignProgress,
  recordCampaignVictory,
  saveCampaignProgress,
  validateCampaignProgress,
} from './campaignProgress';

function createMemoryStorage(initialValue = null) {
  let value = initialValue;
  return {
    getItem: jest.fn(() => value),
    setItem: jest.fn((key, nextValue) => {
      if (key === CAMPAIGN_PROGRESS_STORAGE_KEY) {
        value = nextValue;
      }
    }),
  };
}

test('loads defaults when no saved campaign exists', () => {
  const storage = createMemoryStorage();

  expect(loadCampaignProgress(storage)).toEqual({
    progress: createInitialCampaignProgress(),
    error: null,
  });
});

test('round-trips valid progress and retains unlock requirements', () => {
  const storage = createMemoryStorage();
  const expected = recordCampaignVictory(
    createInitialCampaignProgress(),
    'easy',
    3,
  );

  saveCampaignProgress(expected, storage);

  expect(storage.setItem).toHaveBeenCalledWith(
    CAMPAIGN_PROGRESS_STORAGE_KEY,
    expect.stringContaining('"version":1'),
  );
  expect(loadCampaignProgress(storage)).toEqual({
    progress: expected,
    error: null,
  });
});

test('persists all victories and the completed campaign state', () => {
  const storage = createMemoryStorage();
  let progress = recordCampaignVictory(
    createInitialCampaignProgress(),
    'easy',
    3,
  );
  for (let win = 0; win < 3; win += 1) {
    progress = recordCampaignVictory(progress, 'medium', 3);
  }
  for (let win = 0; win < 3; win += 1) {
    progress = recordCampaignVictory(progress, 'hard', 3);
  }

  saveCampaignProgress(progress, storage);

  expect(loadCampaignProgress(storage)).toEqual({
    progress,
    error: null,
  });
  expect(progress.campaignComplete).toBe(true);
});

test('resets malformed JSON and reports the corrupted save', () => {
  const storage = createMemoryStorage('{not-json');

  expect(loadCampaignProgress(storage)).toEqual({
    progress: createInitialCampaignProgress(),
    error: expect.stringContaining('corrompido'),
  });
});

test('does not trust an unlocked stage that has no qualifying wins', () => {
  const invalidProgress = {
    ...createInitialCampaignProgress(),
    unlockedStageIds: ['easy', 'medium'],
  };
  const storage = createMemoryStorage(
    JSON.stringify({ version: 1, progress: invalidProgress }),
  );

  expect(loadCampaignProgress(storage)).toEqual({
    progress: createInitialCampaignProgress(),
    error: expect.stringContaining('inválidos'),
  });
});

test('rejects inconsistent victory and wave counters', () => {
  expect(
    validateCampaignProgress({
      ...createInitialCampaignProgress(),
      wins: { easy: 1, medium: 0, hard: 0 },
      unlockedStageIds: ['easy', 'medium'],
      easyWavesCompleted: 2,
    }),
  ).toBeNull();
  expect(
    validateCampaignProgress({
      ...createInitialCampaignProgress(),
      campaignComplete: true,
    }),
  ).toBeNull();
  expect(
    validateCampaignProgress({
      ...createInitialCampaignProgress(),
      wins: { easy: 0, medium: 0, hard: 3 },
      campaignComplete: true,
    }),
  ).toBeNull();
  expect(
    validateCampaignProgress({
      ...createInitialCampaignProgress(),
      wins: { easy: 0, medium: 1, hard: 0 },
    }),
  ).toBeNull();
});

test('surfaces storage read and write failures', () => {
  const unreadableStorage = {
    getItem: jest.fn(() => {
      throw new Error('denied');
    }),
  };
  const unwritableStorage = {
    setItem: jest.fn(() => {
      throw new Error('quota exceeded');
    }),
  };

  expect(loadCampaignProgress(unreadableStorage).error).toContain('denied');
  expect(() =>
    saveCampaignProgress(createInitialCampaignProgress(), unwritableStorage),
  ).toThrow('quota exceeded');
});

test('rejects invalid progress before saving it', () => {
  const storage = createMemoryStorage();
  const invalidProgress = {
    ...createInitialCampaignProgress(),
    unlockedStageIds: ['easy', 'hard'],
  };

  expect(() => saveCampaignProgress(invalidProgress, storage)).toThrow(
    'não passou pela validação',
  );
  expect(storage.setItem).not.toHaveBeenCalled();
});
