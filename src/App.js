import './App.css';
import { memo, useCallback, useEffect, useRef, useState } from 'react';
import { drawParty } from './game/renderParty';
import { createWaveEnemies } from './game/waves';
import { getSlotUpgradeCost, purchaseSlotUpgrade } from './game/shop';
import { addPartyMember } from './game/partyRoster';
import { useEnemyPursuit } from './hooks/useEnemyPursuit';
import { usePartyCombat } from './hooks/usePartyCombat';
import { usePartyMovement } from './hooks/usePartyMovement';
import { usePlayerDirection } from './hooks/usePlayerDirection';
import { useWaveManager } from './hooks/useWaveManager';
import { useRecruitSpawns } from './hooks/useRecruitSpawns';
import GameOverScreen from './components/GameOverScreen';
import PartyInspector from './components/PartyInspector';
import ClassGuideModal from './components/ClassGuideModal';
import { hasCanvasBoundaryCollision } from './game/boundaries';
import { loadGameAssets } from './game/assets';
import {
  MainMenu,
  StageSelectionScreen,
} from './components/CampaignMenu';
import {
  loadCampaignProgress,
  recordCampaignVictory,
  recordCampaignWaveCompletion,
  saveCampaignProgress,
} from './game/campaignProgress';

const GameHud = memo(function GameHud({
  wave,
  enemyCount,
  wavePhase,
  waveCountdown,
  coins,
  partySize,
  maxPartySlots,
  isPaused,
  isGameOver,
  isQuitPromptOpen,
  onOpenGuide,
  onTogglePause,
  onOpenShop,
  onAbandon,
}) {
  return (
    <section className="game-hud" aria-label="Status do jogo">
      <span>Wave: {wave}</span>
      <span>Inimigos restantes: {enemyCount}</span>
      <span>
        Próxima onda:{' '}
        {wavePhase === 'intermission'
          ? `${waveCountdown}s`
          : wavePhase === 'spawning'
            ? 'preparando'
            : wavePhase === 'boss-spawning'
              ? 'chefe chegando'
              : wavePhase === 'boss'
                ? 'chefe final'
                : wavePhase === 'victory'
                  ? 'vitória'
                  : 'após derrotar os inimigos'}
      </span>
      <span>Moedas: {coins}</span>
      <span>
        Fila: {partySize}/{maxPartySlots}
      </span>
      <button type="button" onClick={onOpenGuide}>
        Guia
      </button>
      <button
        type="button"
        aria-pressed={isPaused}
        disabled={isQuitPromptOpen}
        onClick={onTogglePause}
      >
        {isPaused ? 'Continuar' : 'Pausar'}
      </button>
      <button
        type="button"
        disabled={isPaused || isGameOver}
        onClick={onOpenShop}
      >
        Loja
      </button>
      <button
        type="button"
        disabled={isGameOver || isQuitPromptOpen}
        onClick={onAbandon}
      >
        Abandonar
      </button>
    </section>
  );
});

function GameSession({
  stageId,
  onRestart,
  onReturnToSelection,
  onWaveCompleted,
  onVictory,
  campaignStorageError,
  assets,
  assetErrors,
}) {
  const canvasRef = useRef(null);
  const [followerIds, setFollowerIds] = useState([
    'follower-0',
    'follower-1',
    'follower-2',
    'follower-3',
  ]);
  const [classById, setClassById] = useState({
    'follower-0': { classType: 'ice-witch', name: 'Bruxa de Gelo' },
    'follower-1': { classType: 'druid', name: 'Druida' },
    'follower-2': { classType: 'wind-mage', name: 'Mago de Vento' },
    'follower-3': { classType: 'necromancer', name: 'Necromante' },
  });
  const [maxPartySlots, setMaxPartySlots] = useState(7);
  const [slotUpgradeCount, setSlotUpgradeCount] = useState(0);
  const [isShopOpen, setIsShopOpen] = useState(false);
  const [isGuideOpen, setIsGuideOpen] = useState(false);
  const [isGameOver, setIsGameOver] = useState(false);
  const [isVictory, setIsVictory] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [isQuitPromptOpen, setIsQuitPromptOpen] = useState(false);
  const outcomeRef = useRef(null);
  const isGameActive = !isPaused && !isGameOver && !isQuitPromptOpen;
  const direction = usePlayerDirection(isGameActive);
  const party = usePartyMovement(direction, {
    followerIds,
    classById,
    active: isGameActive,
  });
  const pursuit = useEnemyPursuit(
    party,
    isGameActive,
    () => createWaveEnemies(1, stageId),
  );
  const enemies = pursuit.enemies;
  const combat = usePartyCombat(
    party,
    enemies,
    isGameActive,
    pursuit.applySlow,
    pursuit.applyKnockback,
  );
  const handleWaveCompleted = useCallback(
    (wave) => onWaveCompleted(stageId, wave),
    [onWaveCompleted, stageId],
  );
  const waveInfo = useWaveManager(
    pursuit.spawnEnemies,
    isGameActive,
    combat.enemies.length,
    stageId,
    handleWaveCompleted,
  );
  const recruits = useRecruitSpawns(
    party,
    maxPartySlots,
    (recruit) => {
      const result = addPartyMember(
        followerIds,
        recruit.id,
        maxPartySlots,
      );
      if (result.added) {
        setFollowerIds(result.followerIds);
        setClassById((current) => ({
          ...current,
          [recruit.id]: {
            classType: recruit.classType,
            name: recruit.name,
            color: recruit.color,
            maxHp: recruit.maxHp,
            hp: recruit.hp,
            auraRange: recruit.auraRange,
            auraDamage: recruit.auraDamage,
          },
        }));
        if (recruit.isRare) {
          combat.addCoins(50);
        }
      }
    },
    isGameActive,
    waveInfo.wave,
  );
  const slotUpgradeCost = getSlotUpgradeCost(slotUpgradeCount);
  const openGuide = useCallback(() => setIsGuideOpen(true), []);
  const closeGuide = useCallback(() => setIsGuideOpen(false), []);
  const togglePause = useCallback(
    () => setIsPaused((paused) => !paused),
    [],
  );
  const openShop = useCallback(() => setIsShopOpen(true), []);
  const { coins, spendCoins } = combat;

  useEffect(() => {
    if (isGameOver || isQuitPromptOpen) {
      return undefined;
    }

    const handlePauseKeyDown = (event) => {
      if (event.key.toLowerCase() !== 'p' || event.repeat) {
        return;
      }

      event.preventDefault();
      setIsPaused((paused) => !paused);
    };

    window.addEventListener('keydown', handlePauseKeyDown);
    return () => window.removeEventListener('keydown', handlePauseKeyDown);
  }, [isGameOver, isQuitPromptOpen]);

  const handleSlotUpgrade = useCallback(() => {
    const purchase = purchaseSlotUpgrade({
      coins,
      maxPartySlots,
      upgradeCount: slotUpgradeCount,
    });

    if (!purchase.purchased || !spendCoins(purchase.cost)) {
      return;
    }

    setMaxPartySlots(purchase.maxPartySlots);
    setSlotUpgradeCount(purchase.upgradeCount);
  }, [coins, spendCoins, maxPartySlots, slotUpgradeCount]);

  useEffect(() => {
    if (
      hasCanvasBoundaryCollision(
        party.leader,
        canvasRef.current.width,
        canvasRef.current.height,
      )
    ) {
      outcomeRef.current = 'defeat';
      setIsGameOver(true);
      return;
    }

    const survivingFollowerIds = combat.party.followers.map(({ id }) => id);
    if (
      survivingFollowerIds.length !== followerIds.length ||
      survivingFollowerIds.some((id, index) => id !== followerIds[index])
    ) {
      setFollowerIds(survivingFollowerIds);
      const removedIds = followerIds.filter(
        (id) => !survivingFollowerIds.includes(id),
      );
      if (removedIds.length > 0) {
        setClassById((current) => {
          const next = { ...current };
          removedIds.forEach((id) => delete next[id]);
          return next;
        });
      }
    }

    if (combat.leaderDead || combat.isGameOver) {
      outcomeRef.current = 'defeat';
      setIsGameOver(true);
    }
  }, [combat, followerIds, party.leader]);

  useEffect(() => {
    if (
      waveInfo.phase !== 'victory' ||
      outcomeRef.current !== null ||
      combat.leaderDead ||
      combat.isGameOver ||
      hasCanvasBoundaryCollision(
        party.leader,
        canvasRef.current.width,
        canvasRef.current.height,
      )
    ) {
      return;
    }

    outcomeRef.current = 'victory';
    setIsVictory(true);
    setIsGameOver(true);
    onVictory(stageId, waveInfo.completedWaves);
  }, [
    combat.isGameOver,
    combat.leaderDead,
    onVictory,
    party.leader,
    stageId,
    waveInfo.completedWaves,
    waveInfo.phase,
  ]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas.getContext('2d');

    if (!context) {
      throw new Error('O navegador não conseguiu criar o contexto 2D do canvas.');
    }

    drawParty(
      context,
      combat.party,
      canvas.width,
      canvas.height,
      combat.enemies,
      combat.projectiles,
      combat.healingEffects,
      combat.shockwaves,
      combat.skeletons,
      combat.coinDrops,
      combat.coinPickupEffects,
      recruits,
      combat.particles,
      combat.floatingTexts,
      assets,
    );
  }, [assets, combat, recruits]);

  return (
    <main className="App">
      <GameHud
        wave={waveInfo.wave}
        enemyCount={combat.enemies.length}
        wavePhase={waveInfo.phase}
        waveCountdown={waveInfo.countdown}
        coins={combat.coins}
        partySize={combat.party.followers.length + 1}
        maxPartySlots={maxPartySlots}
        isPaused={isPaused}
        isGameOver={isGameOver}
        isQuitPromptOpen={isQuitPromptOpen}
        onOpenGuide={openGuide}
        onTogglePause={togglePause}
        onOpenShop={openShop}
        onAbandon={() => setIsQuitPromptOpen(true)}
      />

      <canvas
        ref={canvasRef}
        className="game-canvas"
        width={800}
        height={600}
        data-stage-id={stageId}
        data-direction-x={direction.x}
        data-direction-y={direction.y}
        data-leader-x={party.leader.x}
        data-leader-y={party.leader.y}
        data-follower-count={party.followers.length}
        data-enemy-count={combat.enemies.length}
        data-coins={combat.coins}
        data-recruit-count={recruits.length}
        aria-label="Área do jogo"
      />
      {assetErrors.length > 0 && (
        <p className="asset-load-error" role="status">
          Algumas imagens não puderam ser carregadas. O jogo está usando os
          desenhos de reserva. {assetErrors.join(' ')}
        </p>
      )}
      {campaignStorageError && (
        <p className="campaign-storage-error" role="alert">
          {campaignStorageError}
        </p>
      )}

      <PartyInspector
        leader={combat.party.leader}
        followers={combat.party.followers}
        maxPartySlots={maxPartySlots}
        coins={combat.coins}
        slotUpgradeCost={slotUpgradeCost}
        onSlotUpgrade={handleSlotUpgrade}
        isPaused={isPaused}
        isGameOver={isGameOver}
      />

      <ClassGuideModal
        isOpen={isGuideOpen}
        onClose={closeGuide}
      />

      {isPaused && !isGameOver && (
        <section className="pause-overlay" aria-live="polite">
          <h1>Jogo pausado</h1>
          <p>Pressione P ou Continuar para retomar.</p>
        </section>
      )}
      {isQuitPromptOpen && (
        <section
          className="pause-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="abandon-title"
        >
          <h1 id="abandon-title">Abandonar partida?</h1>
          <p>Esta tentativa não contará como vitória.</p>
          <button
            type="button"
            onClick={() => setIsQuitPromptOpen(false)}
          >
            Continuar jogando
          </button>
          <button type="button" onClick={onReturnToSelection}>
            Abandonar tentativa
          </button>
        </section>
      )}
      {isShopOpen && (
        <section
          className="shop-panel"
          role="dialog"
          aria-modal="true"
          aria-labelledby="shop-title"
        >
          <button
            className="shop-close"
            type="button"
            aria-label="Fechar loja"
            onClick={() => setIsShopOpen(false)}
          >
            ×
          </button>
          <h2 id="shop-title">Loja</h2>
          <p>+1 Slot de Fila — {slotUpgradeCost} moedas</p>
          <button
            type="button"
            disabled={combat.coins < slotUpgradeCost}
            onClick={handleSlotUpgrade}
          >
            Comprar +1 slot
          </button>
        </section>
      )}
      {isGameOver && (
        <GameOverScreen
          wavesSurvived={waveInfo.completedWaves}
          enemiesDefeated={combat.enemiesDefeated}
          coinsCollected={combat.coinsCollected}
          isVictory={isVictory}
          onRestart={onRestart}
          onReturnToSelection={onReturnToSelection}
        />
      )}
    </main>
  );
}

function App() {
  const [screen, setScreen] = useState('main-menu');
  const [selectedStageId, setSelectedStageId] = useState('easy');
  const [gameRun, setGameRun] = useState(0);
  const [campaignStorageState, setCampaignStorageState] = useState(
    () => loadCampaignProgress(),
  );
  const campaignProgress = campaignStorageState.progress;
  const campaignStorageError = campaignStorageState.error;
  const previousCampaignProgress = useRef(campaignProgress);
  const loadedAssetsByStage = useRef({});
  const [gameAssetState, setGameAssetState] = useState({
    stageId: null,
    isLoading: true,
    assets: {},
    errors: [],
  });
  const handleWaveCompleted = useCallback((stageId, wave) => {
    setCampaignStorageState((currentState) => {
      const progress = recordCampaignWaveCompletion(
        currentState.progress,
        stageId,
        wave,
      );
      return progress === currentState.progress
        ? currentState
        : { ...currentState, progress };
    });
  }, []);
  const handleVictory = useCallback((stageId, completedWaves) => {
    setCampaignStorageState((currentState) => ({
      ...currentState,
      progress: recordCampaignVictory(
        currentState.progress,
        stageId,
        completedWaves,
      ),
    }));
  }, []);

  useEffect(() => {
    if (previousCampaignProgress.current === campaignProgress) {
      return;
    }

    previousCampaignProgress.current = campaignProgress;
    try {
      saveCampaignProgress(campaignProgress);
      setCampaignStorageState((currentState) => ({
        ...currentState,
        error: null,
      }));
    } catch (error) {
      setCampaignStorageState((currentState) => ({
        ...currentState,
        error: `Não foi possível salvar o progresso da campanha: ${error.message}`,
      }));
    }
  }, [campaignProgress]);

  useEffect(() => {
    if (screen !== 'game') {
      return undefined;
    }

    const cachedAssets = loadedAssetsByStage.current[selectedStageId];
    if (cachedAssets) {
      setGameAssetState(cachedAssets);
      return undefined;
    }

    let isMounted = true;

    setGameAssetState({
      stageId: selectedStageId,
      isLoading: true,
      assets: {},
      errors: [],
    });

    loadGameAssets(selectedStageId)
      .then((result) => {
        if (isMounted) {
          const nextState = {
            ...result,
            stageId: selectedStageId,
            isLoading: false,
          };
          loadedAssetsByStage.current[selectedStageId] = nextState;
          setGameAssetState(nextState);
        }
      })
      .catch((error) => {
        if (isMounted) {
          const nextState = {
            stageId: selectedStageId,
            isLoading: false,
            assets: {},
            errors: [error.message],
          };
          loadedAssetsByStage.current[selectedStageId] = nextState;
          setGameAssetState(nextState);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [screen, selectedStageId]);

  if (screen === 'main-menu') {
    return (
      <MainMenu
        storageError={campaignStorageError}
        onPlay={() => setScreen('stage-selection')}
      />
    );
  }

  if (screen === 'stage-selection') {
    return (
      <StageSelectionScreen
        progress={campaignProgress}
        storageError={campaignStorageError}
        onSelectStage={(stageId) => {
          setSelectedStageId(stageId);
          setGameRun((currentRun) => currentRun + 1);
          setScreen('game');
        }}
        onBack={() => setScreen('main-menu')}
      />
    );
  }

  if (
    gameAssetState.isLoading ||
    gameAssetState.stageId !== selectedStageId
  ) {
    return (
      <main className="App campaign-app">
        <p role="status">Carregando arena...</p>
      </main>
    );
  }

  return (
    <GameSession
      key={`${selectedStageId}-${gameRun}`}
      stageId={selectedStageId}
      onWaveCompleted={handleWaveCompleted}
      onVictory={handleVictory}
      campaignStorageError={campaignStorageError}
      assets={gameAssetState.assets}
      assetErrors={gameAssetState.errors}
      onRestart={() => setGameRun((currentRun) => currentRun + 1)}
      onReturnToSelection={() => setScreen('stage-selection')}
    />
  );
}

export default App;
