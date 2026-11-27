import { useRef, useState } from 'react';
import { createWaveEnemies } from '../game/waves';
import { useGameLoop } from './useGameLoop';

export const WAVE_INTERMISSION = 3;

export function useWaveManager(spawnEnemies, active = true, enemyCount = 0) {
  const [wave, setWave] = useState(1);
  const [phase, setPhase] = useState('active');
  const [countdown, setCountdown] = useState(0);
  const elapsedRef = useRef(0);
  const waveRef = useRef(1);
  const phaseRef = useRef('active');
  const spawnEnemiesRef = useRef(spawnEnemies);
  spawnEnemiesRef.current = spawnEnemies;

  useGameLoop((deltaTime) => {
    if (deltaTime <= 0) {
      return;
    }

    if (phaseRef.current === 'active') {
      if (enemyCount === 0) {
        phaseRef.current = 'intermission';
        elapsedRef.current = 0;
        setPhase('intermission');
        setCountdown(WAVE_INTERMISSION);
      }
      return;
    }

    if (phaseRef.current === 'spawning') {
      if (enemyCount > 0) {
        phaseRef.current = 'active';
        setPhase('active');
      }
      return;
    }

    elapsedRef.current += deltaTime;
    const remaining = Math.max(
      0,
      Math.ceil(WAVE_INTERMISSION - elapsedRef.current - 1e-9),
    );
    setCountdown(remaining);

    if (elapsedRef.current + 1e-9 >= WAVE_INTERMISSION) {
      waveRef.current += 1;
      phaseRef.current = 'spawning';
      setWave(waveRef.current);
      setPhase('spawning');
      spawnEnemiesRef.current(createWaveEnemies(waveRef.current));
    }
  }, active);

  return { wave, phase, countdown };
}
