import { useRef, useState } from 'react';
import { CAMPAIGN_WAVE_COUNT } from '../game/campaignStages';
import { createCampaignBoss, createWaveEnemies } from '../game/waves';
import { useGameLoop } from './useGameLoop';

export const WAVE_INTERMISSION = 3;

export function useWaveManager(
  spawnEnemies,
  active = true,
  enemyCount = 0,
  stageId = 'easy',
  onWaveCompleted = () => {},
) {
  const [wave, setWave] = useState(1);
  const [phase, setPhase] = useState('active');
  const [countdown, setCountdown] = useState(0);
  const [completedWaves, setCompletedWaves] = useState(0);
  const elapsedRef = useRef(0);
  const waveRef = useRef(1);
  const phaseRef = useRef('active');
  const spawnEnemiesRef = useRef(spawnEnemies);
  const stageIdRef = useRef(stageId);
  const onWaveCompletedRef = useRef(onWaveCompleted);
  spawnEnemiesRef.current = spawnEnemies;
  stageIdRef.current = stageId;
  onWaveCompletedRef.current = onWaveCompleted;

  useGameLoop((deltaTime) => {
    if (deltaTime <= 0) {
      return;
    }

    if (phaseRef.current === 'active') {
      if (enemyCount === 0) {
        phaseRef.current = 'intermission';
        elapsedRef.current = 0;
        setCompletedWaves(waveRef.current);
        onWaveCompletedRef.current(waveRef.current);
        setPhase('intermission');
        setCountdown(WAVE_INTERMISSION);
      }
      return;
    }

    if (
      phaseRef.current === 'spawning' ||
      phaseRef.current === 'boss-spawning'
    ) {
      if (enemyCount > 0) {
        const nextPhase =
          phaseRef.current === 'boss-spawning' ? 'boss' : 'active';
        phaseRef.current = nextPhase;
        setPhase(nextPhase);
      }
      return;
    }

    if (phaseRef.current === 'boss') {
      if (enemyCount === 0) {
        phaseRef.current = 'victory';
        setPhase('victory');
      }
      return;
    }

    if (phaseRef.current !== 'intermission') {
      return;
    }

    elapsedRef.current += deltaTime;
    const remaining = Math.max(
      0,
      Math.ceil(WAVE_INTERMISSION - elapsedRef.current - 1e-9),
    );
    setCountdown(remaining);

    if (elapsedRef.current + 1e-9 >= WAVE_INTERMISSION) {
      elapsedRef.current = 0;
      if (waveRef.current < CAMPAIGN_WAVE_COUNT) {
        waveRef.current += 1;
        phaseRef.current = 'spawning';
        setWave(waveRef.current);
        setPhase('spawning');
        spawnEnemiesRef.current(
          createWaveEnemies(waveRef.current, stageIdRef.current),
        );
      } else {
        phaseRef.current = 'boss-spawning';
        setPhase('boss-spawning');
        spawnEnemiesRef.current([createCampaignBoss(stageIdRef.current)]);
      }
    }
  }, active);

  return { wave, phase, countdown, completedWaves };
}
