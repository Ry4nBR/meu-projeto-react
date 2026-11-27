import { fireEvent, render, screen } from '@testing-library/react';
import {
  INITIAL_CAMPAIGN_MENU_PROGRESS,
  MainMenu,
  StageSelectionScreen,
} from './CampaignMenu';

test('starts campaign navigation from the main menu', () => {
  const onPlay = jest.fn();
  render(<MainMenu onPlay={onPlay} />);

  fireEvent.click(screen.getByRole('button', { name: 'Jogar campanha' }));

  expect(onPlay).toHaveBeenCalledTimes(1);
});

test('shows map previews, initial availability, and unlock requirements', () => {
  const { container } = render(
    <StageSelectionScreen
      progress={INITIAL_CAMPAIGN_MENU_PROGRESS}
      onSelectStage={jest.fn()}
      onBack={jest.fn()}
    />,
  );

  expect(screen.getByAltText('Prévia da arena Masmorra')).toHaveAttribute(
    'src',
    '/assets/maps/arena_masmorra.jfif',
  );
  expect(
    screen.getByRole('button', {
      name: 'Selecionar fase Fácil — Masmorra',
    }),
  ).toBeEnabled();
  expect(
    screen.getByRole('button', {
      name: 'Selecionar fase Médio — Floresta',
    }),
  ).toBeDisabled();
  expect(
    screen.getByRole('button', {
      name: 'Selecionar fase Difícil — Castelo',
    }),
  ).toBeDisabled();
  expect(
    container.querySelectorAll(
      '.stage-card[data-status="bloqueada"] [aria-hidden="true"]',
    ),
  ).toHaveLength(2);
  expect(
    screen.getByText('Requer 3 ondas fáceis concluídas e o chefe final derrotado'),
  ).toBeInTheDocument();
  expect(
    screen.getByText(
      'Ondas fáceis: 0/3; derrote o chefe para liberar Médio',
    ),
  ).toBeInTheDocument();
  expect(screen.getAllByText('Vitórias: 0')).toHaveLength(3);
});

test('marks cleared phases and shows campaign completion status', () => {
  const progress = {
    unlockedStageIds: ['easy', 'medium', 'hard'],
    wins: { easy: 1, medium: 3, hard: 3 },
    easyWavesCompleted: 3,
    campaignComplete: true,
  };

  render(
    <StageSelectionScreen
      progress={progress}
      onSelectStage={jest.fn()}
      onBack={jest.fn()}
    />,
  );

  expect(screen.getByRole('status')).toHaveTextContent('Campanha concluída');
  expect(screen.getAllByText('Concluída')).toHaveLength(3);
  expect(
    screen.getByText('Vitórias no Médio: 3/3 para liberar Difícil'),
  ).toBeInTheDocument();
  expect(
    screen.getByText('Vitórias no Difícil: 3/3 para concluir a campanha'),
  ).toBeInTheDocument();
  expect(
    screen.getByRole('button', {
      name: 'Selecionar fase Difícil — Castelo',
    }),
  ).toBeEnabled();
});

test('allows selecting unlocked phases and returning to the main menu', () => {
  const onSelectStage = jest.fn();
  const onBack = jest.fn();
  render(
    <StageSelectionScreen
      progress={INITIAL_CAMPAIGN_MENU_PROGRESS}
      onSelectStage={onSelectStage}
      onBack={onBack}
    />,
  );

  fireEvent.click(
    screen.getByRole('button', {
      name: 'Selecionar fase Fácil — Masmorra',
    }),
  );
  fireEvent.click(screen.getByRole('button', { name: 'Voltar ao menu' }));

  expect(onSelectStage).toHaveBeenCalledWith('easy');
  expect(onBack).toHaveBeenCalledTimes(1);
});
