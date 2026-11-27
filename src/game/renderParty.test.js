import { drawParty } from './renderParty';
import { ENEMY_CATALOG } from './campaignStages';

function createContext() {
  return {
    arc: jest.fn(),
    beginPath: jest.fn(),
    clearRect: jest.fn(),
    fill: jest.fn(),
    fillRect: jest.fn(),
    lineTo: jest.fn(),
    moveTo: jest.fn(),
    stroke: jest.fn(),
    drawImage: jest.fn(),
    strokeRect: jest.fn(),
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    shadowColor: '',
    shadowBlur: 0,
    font: '',
    textAlign: '',
    textBaseline: '',
    globalAlpha: 1,
    fillText: jest.fn(),
  };
}

test('draws followers in blue, the leader in gold, and a direction indicator', () => {
  const context = createContext();
  const party = {
    leader: { x: 100, y: 120 },
    followers: [{ x: 80, y: 120 }, { x: 60, y: 120 }],
    direction: { x: 0, y: -1 },
  };

  drawParty(context, party);

  expect(context.clearRect).toHaveBeenCalledWith(0, 0, 800, 600);
  expect(context.arc).toHaveBeenNthCalledWith(
    1,
    80,
    120,
    9,
    0,
    Math.PI * 2,
  );
  expect(context.arc).toHaveBeenNthCalledWith(
    2,
    60,
    120,
    9,
    0,
    Math.PI * 2,
  );
  expect(context.arc).toHaveBeenNthCalledWith(
    3,
    100,
    120,
    12,
    0,
    Math.PI * 2,
  );
  expect(context.fillStyle).toBe('#ffd700');
  expect(context.strokeStyle).toBe('#ffd700');
  expect(context.moveTo).toHaveBeenCalledWith(100, 120);
  expect(context.lineTo).toHaveBeenCalledWith(100, 96);
  expect(context.stroke).toHaveBeenCalled();
});

test('draws an ice projectile on the canvas', () => {
  const context = createContext();
  const party = {
    leader: { x: 100, y: 120 },
    followers: [],
    direction: { x: 1, y: 0 },
  };

  drawParty(context, party, 800, 600, [], [{ x: 40, y: 50 }]);

  expect(context.arc).toHaveBeenNthCalledWith(
    2,
    40,
    50,
    5,
    0,
    Math.PI * 2,
  );
  expect(context.fillStyle).toBe('#9be7ff');
});

test('draws a temporary green healing aura', () => {
  const context = createContext();
  const party = {
    leader: { x: 100, y: 120 },
    followers: [],
    direction: { x: 1, y: 0 },
  };

  drawParty(context, party, 800, 600, [], [], [
    { x: 40, y: 50, timeRemaining: 0.3 },
  ]);

  expect(context.arc).toHaveBeenNthCalledWith(
    2,
    40,
    50,
    20,
    0,
    Math.PI * 2,
  );
  expect(context.strokeStyle).toBe('#38ef7d');
  expect(context.globalAlpha).toBe(1);
});

test('draws an expanding Wind Mage shockwave', () => {
  const context = createContext();
  const party = {
    leader: { x: 100, y: 120 },
    followers: [],
    direction: { x: 1, y: 0 },
  };

  drawParty(context, party, 800, 600, [], [], [], [
    { x: 40, y: 50, radius: 48 },
  ]);

  expect(context.arc).toHaveBeenNthCalledWith(
    2,
    40,
    50,
    48,
    0,
    Math.PI * 2,
  );
  expect(context.strokeStyle).toBe('#b7f7ff');
  expect(context.globalAlpha).toBe(1);
});

test('renders autonomous skeleton minions with their own health bar', () => {
  const context = createContext();
  const party = {
    leader: { x: 100, y: 120 },
    followers: [],
    direction: { x: 1, y: 0 },
  };

  drawParty(context, party, 800, 600, [], [], [], [], [
    { id: 'skeleton-1', x: 40, y: 50, hp: 30, maxHp: 60, radius: 7 },
  ]);

  expect(context.arc).toHaveBeenNthCalledWith(
    2,
    40,
    50,
    7,
    0,
    Math.PI * 2,
  );
  expect(context.fillRect).toHaveBeenCalled();
});

test('draws gold coins with a glow and fading alpha', () => {
  const context = createContext();
  const party = {
    leader: { x: 100, y: 120 },
    followers: [],
    direction: { x: 1, y: 0 },
  };

  drawParty(context, party, 800, 600, [], [], [], [], [], [
    { x: 40, y: 50, timeRemaining: 5, value: 3 },
  ]);

  expect(context.arc).toHaveBeenNthCalledWith(
    2,
    40,
    50,
    6,
    0,
    Math.PI * 2,
  );
  expect(context.fillStyle).toBe('#ffd700');
  expect(context.shadowBlur).toBe(0);
  expect(context.globalAlpha).toBe(1);
});

test('draws the pickup animation around a collected coin', () => {
  const context = createContext();
  const party = {
    leader: { x: 100, y: 120 },
    followers: [],
    direction: { x: 1, y: 0 },
  };

  drawParty(context, party, 800, 600, [], [], [], [], [], [], [
    { x: 40, y: 50, timeRemaining: 0.2 },
  ]);

  expect(context.arc).toHaveBeenNthCalledWith(
    2,
    40,
    50,
    14,
    0,
    Math.PI * 2,
  );
  expect(context.strokeStyle).toBe('#fff2a8');
});

test('draws fading impact particles on the canvas', () => {
  const context = createContext();
  const party = {
    leader: { x: 100, y: 120 },
    followers: [],
    direction: { x: 1, y: 0 },
  };

  drawParty(context, party, 800, 600, [], [], [], [], [], [], [], [], [
    { x: 40, y: 50, color: '#ff7772', timeRemaining: 0.2 },
  ]);

  expect(context.arc).toHaveBeenNthCalledWith(
    2,
    40,
    50,
    3,
    0,
    Math.PI * 2,
  );
  expect(context.fillStyle).toBe('#ff7772');
  expect(context.globalAlpha).toBe(1);
});

test('blinks a character while its recent hit effect is active', () => {
  const context = createContext();
  const alphaValues = [];
  let globalAlpha = 1;
  Object.defineProperty(context, 'globalAlpha', {
    get: () => globalAlpha,
    set: (value) => {
      globalAlpha = value;
      alphaValues.push(value);
    },
  });
  const party = {
    leader: { x: 100, y: 120 },
    followers: [{ id: 'hit', x: 80, y: 120, hitRemaining: 0.2 }],
    direction: { x: 1, y: 0 },
  };

  drawParty(context, party);

  expect(alphaValues).toContain(0.35);
  expect(context.globalAlpha).toBe(1);
  expect(context.fill).toHaveBeenCalled();
});

test('draws floating combat text with fillText', () => {
  const context = createContext();
  const party = {
    leader: { x: 100, y: 120 },
    followers: [],
    direction: { x: 1, y: 0 },
  };

  drawParty(
    context,
    party,
    800,
    600,
    [],
    [],
    [],
    [],
    [],
    [],
    [],
    [],
    [],
    [{ id: 't1', x: 100, y: 80, text: '-25', color: '#ff4d4f', timeRemaining: 0.5 }],
  );

  expect(context.fillText).toHaveBeenCalledWith('-25', 100, 80);
});

test('draws leader crown and chibi accessories on followers and skeletons', () => {
  const context = createContext();
  const party = {
    leader: { x: 100, y: 120 },
    followers: [
      { id: 'f1', x: 80, y: 120, classType: 'warrior' },
      { id: 'f2', x: 60, y: 120, classType: 'ice-witch' },
      { id: 'f3', x: 40, y: 120, classType: 'druid' },
    ],
    direction: { x: 1, y: 0 },
  };

  drawParty(context, party, 800, 600, [], [], [], [], [
    { id: 'sk-1', x: 20, y: 120, hp: 50, maxHp: 80, radius: 7 },
  ]);

  expect(context.fillRect).toHaveBeenCalled();
});

test('draws the selected leader sprite frame and arena background', () => {
  const context = createContext();
  const background = { width: 1200, height: 896 };
  const warrior = { width: 1024, height: 1024 };
  const party = {
    leader: { x: 100, y: 120 },
    followers: [],
    direction: { x: -1, y: 0 },
  };

  drawParty(
    context,
    party,
    800,
    600,
    [],
    [],
    [],
    [],
    [],
    [],
    [],
    [],
    [],
    [],
    { background, warrior },
  );

  expect(context.drawImage).toHaveBeenCalledWith(
    background,
    0,
    0,
    800,
    600,
  );
  expect(
    context.drawImage.mock.calls.some(
      ([image, , sourceY]) => image === warrior && sourceY === 256,
    ),
  ).toBe(true);
});

test('renders explicitly typed enemies with their registered stage sprites', () => {
  const context = createContext();
  const goblinSprite = { width: 1024, height: 1024 };
  const unrelatedSprite = { width: 1024, height: 1024 };
  const party = {
    leader: { x: 100, y: 120 },
    followers: [],
    direction: { x: 1, y: 0 },
  };

  drawParty(
    context,
    party,
    800,
    600,
    [{ id: 'wave-1-enemy-2', type: 'goblin', x: 40, y: 50, hp: 50, maxHp: 50 }],
    [],
    [],
    [],
    [],
    [],
    [],
    [],
    [],
    [],
    {
      enemy: unrelatedSprite,
      enemySprites: { goblin: goblinSprite },
    },
  );

  expect(
    context.drawImage.mock.calls.some(([image]) => image === goblinSprite),
  ).toBe(true);
  expect(
    context.drawImage.mock.calls.some(([image]) => image === unrelatedSprite),
  ).toBe(false);
});

test.each(Object.keys(ENEMY_CATALOG))(
  'renders all four directions from the correct frames for %s',
  (type) => {
    const sprite = { width: 1024, height: 1024 };
    const expectedRows =
      ENEMY_CATALOG[type].directionRows || {
        down: 0,
        left: 1,
        right: 2,
        up: 3,
      };
    const directions = {
      down: { x: 0, y: 1 },
      left: { x: -1, y: 0 },
      right: { x: 1, y: 0 },
      up: { x: 0, y: -1 },
    };

    Object.entries(directions).forEach(([direction, vector]) => {
      const context = createContext();
      const party = {
        leader: { x: 100 + vector.x * 100, y: 100 + vector.y * 100 },
        followers: [],
        direction: { x: 0, y: 1 },
      };

      drawParty(
        context,
        party,
        800,
        600,
        [{ id: `test-${type}`, type, x: 100, y: 100 }],
        [],
        [],
        [],
        [],
        [],
        [],
        [],
        [],
        [],
        { enemySprites: { [type]: sprite } },
      );

      const enemyDraw = context.drawImage.mock.calls.find(
        ([image]) => image === sprite,
      );
      expect(enemyDraw[2]).toBe(expectedRows[direction] * 256);
    });
  },
);

test('renders a boss with a larger sprite, name, and health bar', () => {
  const context = createContext();
  const bossSprite = { width: 1024, height: 1024 };
  const party = {
    leader: { x: 100, y: 120 },
    followers: [],
    direction: { x: 1, y: 0 },
  };

  drawParty(
    context,
    party,
    800,
    600,
    [
      {
        id: 'stage-hard-boss',
        type: 'dark-elf',
        name: 'Elfo negro',
        isBoss: true,
        x: 400,
        y: 100,
        hp: 300,
        maxHp: 600,
        radius: 24,
      },
    ],
    [],
    [],
    [],
    [],
    [],
    [],
    [],
    [],
    [],
    { enemySprites: { 'dark-elf': bossSprite } },
  );

  const bossDraw = context.drawImage.mock.calls.find(
    ([image]) => image === bossSprite,
  );
  expect(bossDraw[7]).toBe(68);
  expect(bossDraw[8]).toBe(68);
  expect(context.fillText).toHaveBeenCalledWith('Elfo negro', 400, 68);
  expect(context.fillRect).toHaveBeenCalledWith(368, 68, 64, 4);
});
