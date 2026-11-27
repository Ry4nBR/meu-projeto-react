import { CAMPAIGN_STAGES } from '../game/campaignStages';
import { createInitialCampaignProgress } from '../game/campaignProgress';

export const INITIAL_CAMPAIGN_MENU_PROGRESS = createInitialCampaignProgress();

function getStageProgress(stageId, progress) {
  const isUnlocked = progress.unlockedStageIds.includes(stageId);
  const isComplete =
    stageId === 'easy'
      ? progress.unlockedStageIds.includes('medium')
      : stageId === 'medium'
        ? progress.unlockedStageIds.includes('hard')
        : progress.campaignComplete;

  return {
    isUnlocked,
    isComplete,
    status: !isUnlocked
      ? 'Bloqueada'
      : isComplete
        ? 'Concluída'
        : 'Disponível',
  };
}

function getUnlockRequirement(stageId, progress) {
  if (stageId === 'easy') {
    return `Ondas fáceis: ${Math.min(progress.easyWavesCompleted, 3)}/3; derrote o chefe para liberar Médio`;
  }
  if (stageId === 'medium') {
    return progress.unlockedStageIds.includes('medium')
      ? `Vitórias no Médio: ${progress.wins.medium}/3 para liberar Difícil`
      : 'Requer 3 ondas fáceis concluídas e o chefe final derrotado';
  }
  return progress.unlockedStageIds.includes('hard')
    ? `Vitórias no Difícil: ${progress.wins.hard}/3 para concluir a campanha`
    : 'Requer 3 vitórias completas no Médio';
}

export function MainMenu({ onPlay, storageError }) {
  return (
    <main className="App campaign-app">
      <section className="main-menu-panel" aria-labelledby="campaign-title">
        {storageError && (
          <p className="campaign-storage-error" role="alert">
            {storageError}
          </p>
        )}
        <p className="campaign-eyebrow">Uma campanha de fantasia arcade</p>
        <h1 id="campaign-title">A Jornada dos Heróis</h1>
        <p className="campaign-intro">
          Reúna sua companhia, sobreviva às ondas e vença os guardiões de cada
          arena.
        </p>
        <button className="campaign-primary-button" type="button" onClick={onPlay}>
          Jogar campanha
        </button>
      </section>
    </main>
  );
}

export function StageSelectionScreen({
  progress = INITIAL_CAMPAIGN_MENU_PROGRESS,
  onSelectStage,
  onBack,
  storageError,
}) {
  return (
    <main className="App campaign-app">
      <section className="stage-selection" aria-labelledby="stage-selection-title">
        <header className="campaign-header">
          <div>
            <p className="campaign-eyebrow">Escolha seu próximo desafio</p>
            <h1 id="stage-selection-title">Seleção de fases</h1>
          </div>
          {progress.campaignComplete && (
            <p className="campaign-complete-banner" role="status">
              Campanha concluída! Você pode rejogar as fases desbloqueadas.
            </p>
          )}
        </header>
        {storageError && (
          <p className="campaign-storage-error" role="alert">
            {storageError}
          </p>
        )}
        <div className="stage-card-grid">
          {CAMPAIGN_STAGES.map((stage) => {
            const stageProgress = getStageProgress(stage.id, progress);
            const isLocked = !stageProgress.isUnlocked;

            return (
              <article
                className={`stage-card stage-card-${stage.id}`}
                data-status={stageProgress.status.toLowerCase()}
                key={stage.id}
                aria-labelledby={`stage-${stage.id}-title`}
              >
                <img
                  className="stage-map-preview"
                  src={stage.mapPath}
                  alt={`Prévia da arena ${stage.arenaName}`}
                />
                <div className="stage-card-content">
                  <div className="stage-card-heading">
                    <div>
                      <p className="stage-difficulty">{stage.difficulty}</p>
                      <h2 id={`stage-${stage.id}-title`}>{stage.arenaName}</h2>
                    </div>
                    <span className="stage-status">
                      {isLocked ? (
                        <span aria-hidden="true">🔒 </span>
                      ) : stageProgress.isComplete ? (
                        <span aria-hidden="true">✓ </span>
                      ) : null}
                      {stageProgress.status}
                    </span>
                  </div>
                  <p className="stage-win-count">
                    Vitórias: {progress.wins[stage.id]}
                  </p>
                  <p className="stage-unlock-requirement">
                    {getUnlockRequirement(stage.id, progress)}
                  </p>
                  <button
                    className="stage-select-button"
                    type="button"
                    aria-label={`Selecionar fase ${stage.difficulty} — ${stage.arenaName}`}
                    disabled={isLocked}
                    onClick={() => onSelectStage(stage.id)}
                  >
                    {isLocked ? 'Fase bloqueada' : 'Selecionar fase'}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
        <button className="campaign-back-button" type="button" onClick={onBack}>
          Voltar ao menu
        </button>
      </section>
    </main>
  );
}
