function GameOverScreen({
  wavesSurvived,
  enemiesDefeated,
  coinsCollected,
  isVictory = false,
  onRestart,
  onReturnToSelection,
}) {
  return (
    <section
      className={
        isVictory ? 'game-over-panel victory-panel' : 'game-over-panel'
      }
      role="dialog"
      aria-modal="true"
      aria-labelledby="game-over-title"
      data-result={isVictory ? 'victory' : 'defeat'}
    >
      <h1 id="game-over-title">{isVictory ? 'Vitória!' : 'Game Over'}</h1>
      <dl>
        <div>
          <dt>Waves Sobrevividas</dt>
          <dd>{wavesSurvived}</dd>
        </div>
        <div>
          <dt>Total de Inimigos Derrotados</dt>
          <dd>{enemiesDefeated}</dd>
        </div>
        <div>
          <dt>Moedas Coletadas</dt>
          <dd>{coinsCollected}</dd>
        </div>
      </dl>
      <button type="button" onClick={onRestart}>
        Jogar Novamente
      </button>
      {onReturnToSelection && (
        <button type="button" onClick={onReturnToSelection}>
          Voltar à seleção de fases
        </button>
      )}
    </section>
  );
}

export default GameOverScreen;
