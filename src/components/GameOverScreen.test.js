import { fireEvent, render, screen } from '@testing-library/react';
import GameOverScreen from './GameOverScreen';

test('shows match statistics and lets the player request a restart', () => {
  const onRestart = jest.fn();
  render(
    <GameOverScreen
      wavesSurvived={4}
      enemiesDefeated={27}
      coinsCollected={83}
      onRestart={onRestart}
    />,
  );

  expect(screen.getByRole('dialog', { name: 'Game Over' })).toHaveTextContent(
    'Waves Sobrevividas4Total de Inimigos Derrotados27Moedas Coletadas83',
  );
  fireEvent.click(screen.getByRole('button', { name: 'Jogar Novamente' }));

  expect(onRestart).toHaveBeenCalledTimes(1);
});

test('lets the player return to phase selection after a defeat', () => {
  const onReturnToSelection = jest.fn();
  render(
    <GameOverScreen
      wavesSurvived={1}
      enemiesDefeated={5}
      coinsCollected={3}
      onRestart={jest.fn()}
      onReturnToSelection={onReturnToSelection}
    />,
  );

  fireEvent.click(
    screen.getByRole('button', { name: 'Voltar à seleção de fases' }),
  );

  expect(onReturnToSelection).toHaveBeenCalledTimes(1);
});

test('shows a victory result after the campaign boss is defeated', () => {
  render(
    <GameOverScreen
      wavesSurvived={3}
      enemiesDefeated={32}
      coinsCollected={40}
      isVictory
      onRestart={jest.fn()}
    />,
  );

  expect(screen.getByRole('dialog')).toHaveAttribute(
    'data-result',
    'victory',
  );
  expect(screen.getByRole('dialog')).toHaveClass('victory-panel');
  expect(screen.getByRole('heading', { name: 'Vitória!' })).toBeInTheDocument();
});
