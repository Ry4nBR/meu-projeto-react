# Getting Started with Create React App

This project was bootstrapped with [Create React App](https://github.com/facebook/create-react-app).

## Available Scripts

In the project directory, you can run:

### `npm start`

Runs the app in the development mode.\
Open [http://localhost:3000](http://localhost:3000) to view it in your browser.

The page will reload when you make changes.\
You may also see any lint errors in the console.

### `npm test`

Launches the test runner in the interactive watch mode.\
See the section about [running tests](https://facebook.github.io/create-react-app/docs/running-tests) for more information.

### `npm run build`

Builds the app for production to the `build` folder.\
It correctly bundles React in production mode and optimizes the build for the best performance.

The build is minified and the filenames include the hashes.\
Your app is ready to be deployed!

See the section about [deployment](https://facebook.github.io/create-react-app/docs/deployment) for more information.

### `npm run eject`

**Note: this is a one-way operation. Once you `eject`, you can't go back!**

If you aren't satisfied with the build tool and configuration choices, you can `eject` at any time. This command will remove the single build dependency from your project.

Instead, it will copy all the configuration files and the transitive dependencies (webpack, Babel, ESLint, etc) right into your project so you have full control over them. All of the commands except `eject` will still work, but they will point to the copied scripts so you can tweak them. At this point you're on your own.

You don't have to ever use `eject`. The curated feature set is suitable for small and middle deployments, and you shouldn't feel obligated to use this feature. However we understand that this tool wouldn't be useful if you couldn't customize it when you are ready for it.

## Learn More

You can learn more in the [Create React App documentation](https://facebook.github.io/create-react-app/docs/getting-started).

To learn React, check out the [React documentation](https://reactjs.org/).

### Code Splitting

This section has moved here: [https://facebook.github.io/create-react-app/docs/code-splitting](https://facebook.github.io/create-react-app/docs/code-splitting)

### Analyzing the Bundle Size

This section has moved here: [https://facebook.github.io/create-react-app/docs/analyzing-the-bundle-size](https://facebook.github.io/create-react-app/docs/analyzing-the-bundle-size)

### Making a Progressive Web App

This section has moved here: [https://facebook.github.io/create-react-app/docs/making-a-progressive-web-app](https://facebook.github.io/create-react-app/docs/making-a-progressive-web-app)

### Advanced Configuration

This section has moved here: [https://facebook.github.io/create-react-app/docs/advanced-configuration](https://facebook.github.io/create-react-app/docs/advanced-configuration)

### Deployment

This section has moved here: [https://facebook.github.io/create-react-app/docs/deployment](https://facebook.github.io/create-react-app/docs/deployment)

### `npm run build` fails to minify

This section has moved here: [https://facebook.github.io/create-react-app/docs/troubleshooting#npm-run-build-fails-to-minify](https://facebook.github.io/create-react-app/docs/troubleshooting#npm-run-build-fails-to-minify)

## Ativos visuais

- Spritesheets 4×4 dos heróis e inimigos: `public/assets/sprites/heroes/` e `public/assets/sprites/enemies/`.
- Mapa da arena: `public/assets/maps/arena_masmorra.jfif`, escalado para o Canvas 800×600.
- As spritesheets de inimigos são PNGs RGBA 1024×1024, com quadros de 256×256; os JFIF originais permanecem preservados. Os sprites JFIF dos heróis continuam sendo preparados pelo carregador ao iniciar.
- Para os inimigos, as colunas são os quadros da animação. A ordem padrão das linhas é baixo, esquerda, direita e cima; o Elfo Negro define a ordem lateral própria no catálogo de inimigos.

### Cadastro de arenas da campanha

As arenas e os tipos de inimigos ficam centralizados em `src/game/campaignStages.js`:

- Fácil — Masmorra: inimigo padrão e esqueleto; chefe Satanás.
- Médio — Floresta: goblin; chefe Brutamontes de Pedra.
- Difícil — Castelo: elfo guerreiro e anão; chefe Elfo Negro.

O carregador recebe o identificador da dificuldade e carrega somente o mapa e os sprites cadastrados para aquela fase, além das spritesheets dos heróis e do esqueleto usado pela habilidade do necromante.

### Navegação da campanha

O jogo abre no menu principal. A opção **Jogar campanha** leva à seleção de fases, onde a Masmorra começa disponível e Floresta/Castelo aparecem bloqueadas até que a progressão da campanha as libere. Cada fase mostra a prévia da arena, o número de vitórias e o requisito de desbloqueio. Após uma derrota, é possível voltar à seleção ou reiniciar a mesma fase.

## Progressão da campanha

Cada dificuldade possui três ondas finitas. Uma nova onda só começa após eliminar todos os inimigos da atual e aguardar três segundos; depois da terceira onda, surge uma única vez o chefe daquela arena. Derrotar o chefe conclui a tentativa. Abandonar, perder ou reiniciar não registra vitória.

Uma vitória na Fácil libera a Média; três vitórias completas na Média liberam a Difícil; três vitórias completas na Difícil concluem a campanha. O progresso das ondas fáceis e as vitórias são atualizados separadamente do estado temporário da partida.

O progresso é salvo em `localStorage` com versão e validação dos contadores, desbloqueios e conclusão. Dados ausentes iniciam a campanha do zero; dados corrompidos ou inconsistentes não desbloqueiam fases e exibem um aviso ao jogador.

Cada integrante recarrega suas habilidades de classe individualmente, inclusive quando há mais de um herói da mesma classe na fila.

A derrota do líder encerra a partida imediatamente; os seguidores restantes não são promovidos.
