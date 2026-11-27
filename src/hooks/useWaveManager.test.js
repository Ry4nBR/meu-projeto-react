import { act, render, screen } from '@testing-library/react';
import { useWaveManager, WAVE_INTERMISSION } from './useWaveManager';

function WaveHarness({
  spawnEnemies,
  enemyCount,
  stageId = 'easy',
  onWaveCompleted = () => {},
}) {
  const { wave, phase, countdown, completedWaves } = useWaveManager(
    spawnEnemies,
    true,
    enemyCount,
    stageId,
    onWaveCompleted,
  );
  return (
    <output aria-label="wave" data-completed-waves={completedWaves}>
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

test('spawns three waves, then one stage boss, and ends only after the boss dies', () => {
  const spawnEnemies = jest.fn();
  const onWaveCompleted = jest.fn();
  const { rerender } = render(
    <WaveHarness
      spawnEnemies={spawnEnemies}
      enemyCount={5}
      onWaveCompleted={onWaveCompleted}
    />,
  );
  let timestamp = 0;
  advanceFrame(timestamp);

  for (let wave = 1; wave <= 3; wave += 1) {
    rerender(
      <WaveHarness
        spawnEnemies={spawnEnemies}
        enemyCount={0}
        onWaveCompleted={onWaveCompleted}
      />,
    );
    timestamp += 50;
    advanceFrame(timestamp);

    for (let frame = 0; frame < WAVE_INTERMISSION * 20; frame += 1) {
      timestamp += 50;
      advanceFrame(timestamp);
    }

    if (wave < 3) {
      expect(screen.getByLabelText('wave')).toHaveTextContent(
        `${wave + 1}:spawning:0`,
      );
      rerender(
        <WaveHarness
          spawnEnemies={spawnEnemies}
          enemyCount={5 + wave * 3}
          onWaveCompleted={onWaveCompleted}
        />,
      );
      timestamp += 50;
      advanceFrame(timestamp);
      continue;
    }

    expect(screen.getByLabelText('wave')).toHaveTextContent('3:boss-spawning:0');
    expect(spawnEnemies).toHaveBeenCalledTimes(3);
    expect(spawnEnemies.mock.calls[2][0]).toEqual([
      expect.objectContaining({
        type: 'satanas',
        isBoss: true,
      }),
    ]);

    rerender(
      <WaveHarness
        spawnEnemies={spawnEnemies}
        enemyCount={1}
        onWaveCompleted={onWaveCompleted}
      />,
    );
    timestamp += 50;
    advanceFrame(timestamp);
    expect(screen.getByLabelText('wave')).toHaveTextContent('3:boss:0');

    rerender(
      <WaveHarness
        spawnEnemies={spawnEnemies}
        enemyCount={0}
        onWaveCompleted={onWaveCompleted}
      />,
    );
    timestamp += 50;
    advanceFrame(timestamp);
    expect(screen.getByLabelText('wave')).toHaveTextContent('3:victory:0');
    timestamp += 50;
    advanceFrame(timestamp);
    expect(spawnEnemies).toHaveBeenCalledTimes(3);
  }

  expect(onWaveCompleted.mock.calls.map(([wave]) => wave)).toEqual([1, 2, 3]);
  expect(screen.getByLabelText('wave')).toHaveAttribute(
    'data-completed-waves',
    '3',
  );
});
