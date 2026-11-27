import { act, render, screen } from '@testing-library/react';
import { useWaveManager, WAVE_INTERMISSION } from './useWaveManager';

function WaveHarness({ spawnEnemies, enemyCount }) {
  const { wave, phase, countdown } = useWaveManager(
    spawnEnemies,
    true,
    enemyCount,
  );
  return (
    <output aria-label="wave">
      {`${wave}:${phase}:${countdown}`}
    </output>
  );
}

let scheduledFrame;

beforeEach(() => {
  jest.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
    scheduledFrame = callback;
    return 1;
  });
  jest.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {});
});

afterEach(() => jest.restoreAllMocks());

function advanceFrame(timestamp) {
  act(() => scheduledFrame(timestamp));
}

test('does not start another wave while enemies remain alive', () => {
  const spawnEnemies = jest.fn();
  render(<WaveHarness spawnEnemies={spawnEnemies} enemyCount={5} />);

  expect(screen.getByLabelText('wave')).toHaveTextContent('1:active:0');
  expect(spawnEnemies).not.toHaveBeenCalled();

  advanceFrame(0);
  advanceFrame(30000);

  expect(screen.getByLabelText('wave')).toHaveTextContent('1:active:0');
  expect(spawnEnemies).not.toHaveBeenCalled();
});

test('starts exactly one next wave after enemies are defeated and intermission ends', () => {
  const spawnEnemies = jest.fn();
  const { rerender } = render(
    <WaveHarness spawnEnemies={spawnEnemies} enemyCount={5} />,
  );

  advanceFrame(0);
  rerender(<WaveHarness spawnEnemies={spawnEnemies} enemyCount={0} />);
  advanceFrame(50);

  expect(screen.getByLabelText('wave')).toHaveTextContent(
    `1:intermission:${WAVE_INTERMISSION}`,
  );
  expect(spawnEnemies).not.toHaveBeenCalled();

  for (let frame = 1; frame <= WAVE_INTERMISSION * 20; frame += 1) {
    advanceFrame(50 + frame * 50);
  }

  expect(screen.getByLabelText('wave')).toHaveTextContent('2:spawning:0');
  expect(spawnEnemies).toHaveBeenCalledTimes(1);
  expect(spawnEnemies.mock.calls[0][0]).toHaveLength(8);

  rerender(<WaveHarness spawnEnemies={spawnEnemies} enemyCount={8} />);
  advanceFrame(50 + (WAVE_INTERMISSION * 20 + 1) * 50);
  expect(screen.getByLabelText('wave')).toHaveTextContent('2:active:0');

  advanceFrame(50 + (WAVE_INTERMISSION * 20 + 2) * 50);
  expect(spawnEnemies).toHaveBeenCalledTimes(1);
});
