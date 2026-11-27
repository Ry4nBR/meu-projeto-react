import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import App from './App';
import * as combatHooks from './hooks/usePartyCombat';
import * as gameAssets from './game/assets';
import * as waveHooks from './hooks/useWaveManager';
import {
  CAMPAIGN_PROGRESS_STORAGE_KEY,
  createInitialCampaignProgress,
  recordCampaignVictory,
  saveCampaignProgress,
} from './game/campaignProgress';

let canvasContext;

beforeEach(() => {
  canvasContext = {
    arc: jest.fn(),
    beginPath: jest.fn(),
    clearRect: jest.fn(),
    fill: jest.fn(),
    fillRect: jest.fn(),
    lineTo: jest.fn(),
    moveTo: jest.fn(),
    stroke: jest.fn(),
    strokeRect: jest.fn(),
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    shadowColor: '',
    shadowBlur: 0,
    font: '',
    textAlign: '',
    textBaseline: '',
    globalAlpha: 1,
    save: jest.fn(),
    restore: jest.fn(),
    closePath: jest.fn(),
    fillText: jest.fn(),
  };
  jest
    .spyOn(HTMLCanvasElement.prototype, 'getContext')
    .mockReturnValue(canvasContext);
});

afterEach(() => {
  jest.restoreAllMocks();
  window.localStorage.clear();
});

async function renderEasyGame() {
  jest.spyOn(gameAssets, 'loadGameAssets').mockResolvedValue({
    assets: {},
    errors: [],
  });
  const app = render(<App />);
  fireEvent.click(screen.getByRole('button', { name: 'Jogar campanha' }));
  fireEvent.click(
    screen.getByRole('button', {
      name: 'Selecionar fase Fácil — Masmorra',
    }),
  );
  await act(async () => {
    await Promise.resolve();
  });
  await screen.findByLabelText('Área do jogo');
  return app;
}

test('shows the main menu and lets the player open phase selection', () => {
  render(<App />);

  fireEvent.click(screen.getByRole('button', { name: 'Jogar campanha' }));

  expect(screen.getByRole('heading', { name: 'Seleção de fases' })).toBeInTheDocument();
});

test('records a valid campaign victory only once and unlocks medium', async () => {
  jest.spyOn(waveHooks, 'useWaveManager').mockReturnValue({
    wave: 3,
    phase: 'victory',
    countdown: 0,
    completedWaves: 3,
  });

  const app = await renderEasyGame();
  expect(
    await screen.findByRole('heading', { name: 'Vitória!' }),
  ).toBeInTheDocument();

  fireEvent.click(
    screen.getByRole('button', { name: 'Voltar à seleção de fases' }),
  );

  expect(screen.getByText('Vitórias: 1')).toBeInTheDocument();
  expect(
    screen.getByRole('button', {
      name: 'Selecionar fase Médio — Floresta',
    }),
  ).toBeEnabled();
  await waitFor(() => {
    const stored = JSON.parse(
      window.localStorage.getItem(CAMPAIGN_PROGRESS_STORAGE_KEY),
    );
    expect(stored.progress.wins.easy).toBe(1);
    expect(stored.progress.unlockedStageIds).toEqual(['easy', 'medium']);
  });

  app.unmount();
  render(<App />);
  fireEvent.click(screen.getByRole('button', { name: 'Jogar campanha' }));
  expect(
    screen.getByRole('button', {
      name: 'Selecionar fase Médio — Floresta',
    }),
  ).toBeEnabled();
});

test('does not unlock phases from corrupt saved data and reports the reset', () => {
  const invalidProgress = {
    ...createInitialCampaignProgress(),
    unlockedStageIds: ['easy', 'medium'],
  };
  window.localStorage.setItem(
    CAMPAIGN_PROGRESS_STORAGE_KEY,
    JSON.stringify({ version: 1, progress: invalidProgress }),
  );
  render(<App />);

  fireEvent.click(screen.getByRole('button', { name: 'Jogar campanha' }));

  expect(screen.getByRole('alert')).toHaveTextContent('dados inválidos');
  expect(
    screen.getByRole('button', {
      name: 'Selecionar fase Médio — Floresta',
    }),
  ).toBeDisabled();
});

test('records the final hard victory and shows the completed campaign', async () => {
  let savedProgress = recordCampaignVictory(
    createInitialCampaignProgress(),
    'easy',
    3,
  );
  for (let win = 0; win < 3; win += 1) {
    savedProgress = recordCampaignVictory(savedProgress, 'medium', 3);
  }
  for (let win = 0; win < 2; win += 1) {
    savedProgress = recordCampaignVictory(savedProgress, 'hard', 3);
  }
  saveCampaignProgress(savedProgress);
  jest.spyOn(gameAssets, 'loadGameAssets').mockResolvedValue({
    assets: {},
    errors: [],
  });
  jest.spyOn(waveHooks, 'useWaveManager').mockReturnValue({
    wave: 3,
    phase: 'victory',
    countdown: 0,
    completedWaves: 3,
  });

  render(<App />);
  fireEvent.click(screen.getByRole('button', { name: 'Jogar campanha' }));
  fireEvent.click(
    screen.getByRole('button', {
      name: 'Selecionar fase Difícil — Castelo',
    }),
  );
  await screen.findByRole('heading', { name: 'Vitória!' });
  fireEvent.click(
    screen.getByRole('button', { name: 'Voltar à seleção de fases' }),
  );

  expect(
    screen.getByText(/Campanha concluída!/),
  ).toBeInTheDocument();
  await waitFor(() => {
    const stored = JSON.parse(
      window.localStorage.getItem(CAMPAIGN_PROGRESS_STORAGE_KEY),
    );
    expect(stored.progress.wins.hard).toBe(3);
    expect(stored.progress.campaignComplete).toBe(true);
  });
});

test('does not count a boss kill if the party is defeated in the same update', async () => {
  const actualUsePartyCombat = combatHooks.usePartyCombat;
  jest.spyOn(waveHooks, 'useWaveManager').mockReturnValue({
    wave: 3,
    phase: 'victory',
    countdown: 0,
    completedWaves: 3,
  });
  jest.spyOn(combatHooks, 'usePartyCombat').mockImplementationOnce((...args) => ({
    ...actualUsePartyCombat(...args),
    leaderDead: true,
    isGameOver: true,
  }));

  await renderEasyGame();
  const result = await screen.findByRole('dialog');
  expect(result).toHaveAttribute('data-result', 'defeat');

  fireEvent.click(
    screen.getByRole('button', { name: 'Voltar à seleção de fases' }),
  );
  expect(screen.getAllByText('Vitórias: 0')).toHaveLength(3);
});

test('abandoning an active stage does not count a victory', async () => {
  await renderEasyGame();

  fireEvent.click(screen.getByRole('button', { name: 'Abandonar' }));
  expect(screen.getByRole('dialog', { name: 'Abandonar partida?' })).toBeInTheDocument();
  fireEvent.click(
    screen.getByRole('button', { name: 'Abandonar tentativa' }),
  );

  expect(screen.getByRole('heading', { name: 'Seleção de fases' })).toBeInTheDocument();
  expect(screen.getAllByText('Vitórias: 0')).toHaveLength(3);
  expect(
    screen.getByRole('button', {
      name: 'Selecionar fase Médio — Floresta',
    }),
  ).toBeDisabled();
});

test('renders the centered game canvas at 800 by 600 pixels', async () => {
  await renderEasyGame();
  render(<App />);

  const canvas = screen.getByLabelText('Área do jogo');
  expect(canvas).toHaveAttribute('width', '800');
  expect(canvas).toHaveAttribute('height', '600');
  expect(canvas.parentElement).toHaveClass('App');
});

test('updates the game direction from keyboard input', async () => {
  await renderEasyGame();

  const canvas = screen.getByLabelText('Área do jogo');
  fireEvent.keyDown(window, { key: 'ArrowUp' });

  expect(canvas).toHaveAttribute('data-direction-x', '0');
  expect(canvas).toHaveAttribute('data-direction-y', '-1');
});

test('pauses and resumes with P or the HUD button', async () => {
  await renderEasyGame();

  const pauseButton = screen.getByRole('button', { name: 'Pausar' });
  fireEvent.keyDown(window, { key: 'p' });

  expect(screen.getByText('Jogo pausado')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Continuar' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  expect(screen.getByRole('button', { name: 'Loja' })).toBeDisabled();

  fireEvent.keyDown(window, { key: 'ArrowUp' });
  expect(screen.getByLabelText('Área do jogo')).toHaveAttribute(
    'data-direction-y',
    '0',
  );

  fireEvent.click(screen.getByRole('button', { name: 'Continuar' }));
  expect(screen.queryByText('Jogo pausado')).not.toBeInTheDocument();
  expect(pauseButton).toHaveAttribute('aria-pressed', 'false');
});

test('pauses and resumes from the HUD button', async () => {
  await renderEasyGame();

  fireEvent.click(screen.getByRole('button', { name: 'Pausar' }));
  expect(screen.getByText('Jogo pausado')).toBeInTheDocument();

  fireEvent.keyDown(window, { key: 'P' });
  expect(screen.queryByText('Jogo pausado')).not.toBeInTheDocument();
});

test('renders party members on the canvas', async () => {
  await renderEasyGame();

  expect(canvasContext.clearRect).toHaveBeenCalledWith(0, 0, 800, 600);
  expect(canvasContext.arc).toHaveBeenCalled();
  expect(canvasContext.fillRect).toHaveBeenCalled();
  expect(canvasContext.stroke).toHaveBeenCalled();
});

test('shows the party size and initial capacity in the game HUD', async () => {
  await renderEasyGame();

  expect(screen.getByText('Fila: 5/7')).toBeInTheDocument();
  expect(screen.getByText(/Inimigos restantes:/)).toBeInTheDocument();
});

test('removes defeated followers from the active party roster', async () => {
  const scheduledFrames = new Map();
  let nextFrameId = 0;
  jest.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
    nextFrameId += 1;
    scheduledFrames.set(nextFrameId, callback);
    return nextFrameId;
  });
  jest.spyOn(window, 'cancelAnimationFrame').mockImplementation((id) => {
    scheduledFrames.delete(id);
  });

  const actualUsePartyCombat = combatHooks.usePartyCombat;
  jest.spyOn(combatHooks, 'usePartyCombat').mockImplementation((...args) => {
    const combat = actualUsePartyCombat(...args);
    return {
      ...combat,
      party: {
        ...combat.party,
        followers: combat.party.followers.filter(
          ({ id }) => id !== 'follower-0',
        ),
      },
    };
  });

  await renderEasyGame();
  const advanceFrame = (timestamp) => {
    const frames = [...scheduledFrames.entries()];
    act(() => {
      frames.forEach(([id, callback]) => {
        scheduledFrames.delete(id);
        callback(timestamp);
      });
    });
  };
  advanceFrame(0);
  advanceFrame(50);

  expect(screen.getByText('Fila: 4/7')).toBeInTheDocument();
});

test('ends the game when the leader dies without removing surviving followers', async () => {
  const actualUsePartyCombat = combatHooks.usePartyCombat;
  jest.spyOn(combatHooks, 'usePartyCombat').mockImplementationOnce((...args) => ({
    ...actualUsePartyCombat(...args),
    leaderDead: true,
    isGameOver: false,
  }));

  await renderEasyGame();

  expect(await screen.findByRole('dialog')).toHaveTextContent('Game Over');
  expect(screen.getByText('Fila: 5/7')).toBeInTheDocument();
  fireEvent.click(
    screen.getByRole('button', { name: 'Voltar à seleção de fases' }),
  );
  expect(screen.getAllByText('Vitórias: 0')).toHaveLength(3);
});

test('opens the slot upgrade shop and disables purchases without enough coins', async () => {
  await renderEasyGame();

  fireEvent.click(screen.getByRole('button', { name: 'Loja' }));

  const shop = screen.getByRole('dialog', { name: 'Loja' });
  expect(shop).toHaveTextContent('+1 Slot de Fila — 50 moedas');
  expect(
    screen.getByRole('button', { name: 'Comprar +1 slot' }),
  ).toBeDisabled();

  fireEvent.click(screen.getByRole('button', { name: 'Fechar loja' }));
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});

test('renders party inspector panel and opens thematic class guide modal', async () => {
  await renderEasyGame();

  expect(screen.getByRole('complementary', { name: 'Painel da Fila' })).toBeInTheDocument();
  expect(screen.getByText('Painel da Fila')).toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: 'Guia' }));
  expect(screen.getByRole('dialog', { name: '🏰 Guia de Classes & Arcade' })).toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: 'Entendido / Jogar' }));
  expect(screen.queryByRole('dialog', { name: '🏰 Guia de Classes & Arcade' })).not.toBeInTheDocument();
});
