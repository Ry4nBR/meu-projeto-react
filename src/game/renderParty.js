import { PARTICLE_LIFETIME } from './particles';
import { drawArenaBorder } from './boundaries';
import { ENEMY_CATALOG } from './campaignStages';

const LEADER_COLOR = '#ffd700';
const FOLLOWER_COLOR = '#4682b4';
const LEADER_RADIUS = 12;
const FOLLOWER_RADIUS = 9;
const ENEMY_RADIUS = 10;
const BOSS_SPRITE_SIZE = 68;
const BOSS_HEALTH_BAR_WIDTH = 64;
const DIRECTION_LENGTH = 24;
const HEALTH_BAR_WIDTH = 28;
const HEALTH_BAR_HEIGHT = 4;
const SPRITE_SIZE = 32;
const SKELETON_SPRITE_SIZE = 24;
const SPRITE_DIRECTION_ROWS = {
  down: 0,
  left: 1,
  right: 2,
  up: 3,
};
const HERO_SPRITES = {
  warrior: 'warrior',
  'ice-witch': 'iceWitch',
  druid: 'druid',
  'wind-mage': 'windMage',
  necromancer: 'necromancer',
  'golden-paladin': 'goldenPaladin',
};

function getDirectionRow(
  direction = { x: 0, y: 1 },
  directionRows = SPRITE_DIRECTION_ROWS,
) {
  if (Math.abs(direction.x) > Math.abs(direction.y)) {
    return direction.x < 0
      ? directionRows.left
      : directionRows.right;
  }
  return direction.y < 0
    ? directionRows.up
    : directionRows.down;
}

function drawSprite(
  context,
  spriteSheet,
  entity,
  direction,
  size = SPRITE_SIZE,
  directionRows,
) {
  if (!spriteSheet || !spriteSheet.width || !spriteSheet.height) {
    return false;
  }

  const columns = 4;
  const rows = 4;
  const frameWidth = spriteSheet.width / columns;
  const frameHeight = spriteSheet.height / rows;
  const frame = Math.floor(Date.now() / 160) % columns;
  const row = getDirectionRow(direction, directionRows);

  const previousSmoothing = context.imageSmoothingEnabled;
  context.imageSmoothingEnabled = false;
  context.drawImage(
    spriteSheet,
    frame * frameWidth,
    row * frameHeight,
    frameWidth,
    frameHeight,
    entity.x - size / 2,
    entity.y - size / 2,
    size,
    size,
  );
  context.imageSmoothingEnabled = previousSmoothing;
  return true;
}

function getEnemySprite(enemy, sprites) {
  const explicitType = enemy.type || enemy.classType;
  if (explicitType) {
    return (
      sprites.enemySprites?.[explicitType] ||
      (explicitType === 'skeleton' ? sprites.skeleton || sprites.enemy : null)
    );
  }

  const numericId = String(enemy.id || '').match(/(\d+)$/);
  const useSkeletonSprite = numericId && Number(numericId[1]) % 2 === 0;
  return useSkeletonSprite
    ? sprites.skeleton || sprites.enemy
    : sprites.enemy || sprites.skeleton;
}

function getRecruitSprite(recruit, sprites) {
  return sprites[HERO_SPRITES[recruit.classType]];
}

function getEnemyDirection(enemy, party) {
  const targets = [party.leader, ...party.followers];
  const target = targets.reduce((nearest, candidate) => {
    const distance = Math.hypot(candidate.x - enemy.x, candidate.y - enemy.y);
    return distance < nearest.distance
      ? { member: candidate, distance }
      : nearest;
  }, { member: party.leader, distance: Infinity }).member;

  return { x: target.x - enemy.x, y: target.y - enemy.y };
}

function drawLeaderCrown(context, x, y, radius) {
  context.fillStyle = '#fff2a8';
  context.fillRect(x - 6, y - radius - 3, 12, 2);
  context.fillRect(x - 6, y - radius - 6, 3, 3);
  context.fillRect(x - 1, y - radius - 7, 3, 4);
  context.fillRect(x + 3, y - radius - 6, 3, 3);
  context.fillStyle = '#ff4d4f';
  context.fillRect(x, y - radius - 2, 2, 2);
}

function drawFollowerAccessories(context, follower, radius) {
  const x = follower.x;
  const y = follower.y;
  switch (follower.classType) {
    case 'warrior':
      context.fillStyle = '#e8e8e8';
      context.fillRect(x - 5, y - 2, 10, 3);
      context.fillStyle = '#1f1f1f';
      context.fillRect(x - 4, y - 1, 8, 1);
      break;
    case 'ice-witch':
      context.fillStyle = '#2c2c54';
      context.fillRect(x - 7, y - radius, 14, 2);
      context.fillRect(x - 4, y - radius - 4, 8, 4);
      context.fillRect(x - 2, y - radius - 7, 4, 3);
      context.fillStyle = '#706fd3';
      context.fillRect(x - 4, y - radius - 1, 8, 1);
      break;
    case 'druid':
      context.fillStyle = '#8b5a2b';
      context.fillRect(x + radius - 2, y - radius, 2, radius * 2);
      context.fillStyle = '#52c41a';
      context.fillRect(x + radius - 3, y - radius - 2, 4, 3);
      break;
    case 'wind-mage':
      context.fillStyle = '#40a9ff';
      context.fillRect(x - 5, y - radius - 2, 10, 2);
      context.fillStyle = '#bae7ff';
      context.fillRect(x + radius - 2, y - radius - 2, 3, 3);
      break;
    case 'necromancer':
      context.fillStyle = '#391085';
      context.fillRect(x - 6, y - radius - 2, 12, 3);
      context.fillStyle = '#9254de';
      context.fillRect(x - 1, y - 1, 2, 2);
      break;
    default:
      break;
  }
}

function drawSkeletonDetails(context, skeleton) {
  const x = skeleton.x;
  const y = skeleton.y;
  context.fillStyle = '#141414';
  context.fillRect(x - 3, y - 1, 2, 2);
  context.fillRect(x + 1, y - 1, 2, 2);
  context.fillRect(x, y + 2, 1, 1);
}

function drawHealthBar(context, entity, radius, width = HEALTH_BAR_WIDTH) {
  if (typeof entity.hp !== 'number' || typeof entity.maxHp !== 'number') {
    return;
  }

  const healthRatio = Math.max(0, Math.min(1, entity.hp / entity.maxHp));
  const left = entity.x - width / 2;
  const top = entity.y - radius - HEALTH_BAR_HEIGHT - 4;

  context.fillStyle = '#d9534f';
  context.fillRect(left, top, width, HEALTH_BAR_HEIGHT);
  context.fillStyle = '#4caf50';
  context.fillRect(left, top, width * healthRatio, HEALTH_BAR_HEIGHT);
}

export function drawParty(
  context,
  party,
  width = 800,
  height = 600,
  enemies = [],
  projectiles = [],
  healingEffects = [],
  shockwaves = [],
  skeletons = [],
  coins = [],
  coinPickupEffects = [],
  recruits = [],
  particles = [],
  floatingTexts = [],
  assets = {},
) {
  context.clearRect(0, 0, width, height);
  drawArenaBorder(context, width, height, assets.background);

  party.followers.forEach((follower, index) => {
    if (follower.classType === 'golden-paladin') {
      context.globalAlpha = 0.28;
      context.fillStyle = '#ffd700';
      context.beginPath();
      context.arc(
        follower.x,
        follower.y,
        follower.auraRange || 54,
        0,
        Math.PI * 2,
      );
      context.fill();
      context.globalAlpha = 1;
      context.shadowColor = '#fff2a8';
      context.shadowBlur = 18;
    }
    context.globalAlpha =
      follower.hitRemaining > 0 &&
      Math.floor(follower.hitRemaining * 20) % 2 === 0
        ? 0.35
        : 1;
    const previousMember =
      index === 0 ? party.leader : party.followers[index - 1];
    const followerDirection = {
      x: previousMember.x - follower.x,
      y: previousMember.y - follower.y,
    };
    const followerSprite = assets[HERO_SPRITES[follower.classType]];
    if (
      !drawSprite(
        context,
        followerSprite,
        follower,
        followerDirection,
      )
    ) {
      context.fillStyle = follower.color || FOLLOWER_COLOR;
      context.beginPath();
      context.arc(follower.x, follower.y, FOLLOWER_RADIUS, 0, Math.PI * 2);
      context.fill();
      drawFollowerAccessories(
        context,
        follower,
        follower.radius || FOLLOWER_RADIUS,
      );
    }
    context.shadowBlur = 0;
    drawHealthBar(context, follower, follower.radius || FOLLOWER_RADIUS);
  });

  context.globalAlpha =
    party.leader.hitRemaining > 0 &&
    Math.floor(party.leader.hitRemaining * 20) % 2 === 0
      ? 0.35
      : 1;
  if (!drawSprite(context, assets.warrior, party.leader, party.direction)) {
    context.fillStyle = LEADER_COLOR;
    context.beginPath();
    context.arc(
      party.leader.x,
      party.leader.y,
      LEADER_RADIUS,
      0,
      Math.PI * 2,
    );
    context.fill();
  }
  drawLeaderCrown(context, party.leader.x, party.leader.y, LEADER_RADIUS);
  drawHealthBar(context, party.leader, LEADER_RADIUS);
  context.fillStyle = LEADER_COLOR;

  context.strokeStyle = LEADER_COLOR;
  context.lineWidth = 3;
  context.beginPath();
  context.moveTo(party.leader.x, party.leader.y);
  context.lineTo(
    party.leader.x + party.direction.x * DIRECTION_LENGTH,
    party.leader.y + party.direction.y * DIRECTION_LENGTH,
  );
  context.stroke();

  enemies.forEach((enemy) => {
    const enemySprite = getEnemySprite(enemy, assets);
    const enemyRadius = enemy.radius || ENEMY_RADIUS;
    const enemyType = enemy.type || enemy.classType;
    if (
      !drawSprite(
        context,
        enemySprite,
        enemy,
        getEnemyDirection(enemy, party),
        enemy.isBoss ? BOSS_SPRITE_SIZE : SPRITE_SIZE,
        ENEMY_CATALOG[enemyType]?.directionRows,
      )
    ) {
      context.fillStyle = enemy.slowRemaining > 0 ? '#78d9ff' : '#d9534f';
      context.beginPath();
      context.arc(enemy.x, enemy.y, enemyRadius, 0, Math.PI * 2);
      context.fill();
    }
    drawHealthBar(
      context,
      enemy,
      enemyRadius,
      enemy.isBoss ? BOSS_HEALTH_BAR_WIDTH : HEALTH_BAR_WIDTH,
    );
    if (enemy.isBoss) {
      context.fillStyle = '#fff2a8';
      context.font = '12px Georgia, serif';
      context.textAlign = 'center';
      context.fillText(enemy.name || 'Chefe', enemy.x, enemy.y - enemyRadius - 8);
    }
  });

  projectiles.forEach((projectile) => {
    context.fillStyle = '#9be7ff';
    context.beginPath();
    context.arc(projectile.x, projectile.y, 5, 0, Math.PI * 2);
    context.fill();
  });

  healingEffects.forEach((effect) => {
    context.globalAlpha = Math.max(
      0,
      Math.min(1, effect.timeRemaining / 0.6),
    );
    context.strokeStyle = '#38ef7d';
    context.lineWidth = 3;
    context.beginPath();
    context.arc(effect.x, effect.y, 20, 0, Math.PI * 2);
    context.stroke();
  });

  shockwaves.forEach((shockwave) => {
    context.globalAlpha = Math.max(
      0,
      1 - shockwave.radius / 120,
    );
    context.strokeStyle = '#b7f7ff';
    context.lineWidth = 4;
    context.beginPath();
    context.arc(
      shockwave.x,
      shockwave.y,
      shockwave.radius,
      0,
      Math.PI * 2,
    );
    context.stroke();
  });

  skeletons.forEach((skeleton) => {
    context.globalAlpha =
      skeleton.hitRemaining > 0 &&
      Math.floor(skeleton.hitRemaining * 20) % 2 === 0
        ? 0.35
        : 1;
    if (
      drawSprite(
        context,
        assets.skeleton,
        skeleton,
        getEnemyDirection(skeleton, { ...party, followers: enemies }),
        SKELETON_SPRITE_SIZE,
        ENEMY_CATALOG.skeleton.directionRows,
      )
    ) {
      context.strokeStyle = '#38ef7d';
      context.lineWidth = 1;
      context.beginPath();
      context.arc(
        skeleton.x,
        skeleton.y,
        (skeleton.radius || 7) + 3,
        0,
        Math.PI * 2,
      );
      context.stroke();
    } else {
      context.fillStyle = '#d8c6ff';
      context.beginPath();
      context.arc(
        skeleton.x,
        skeleton.y,
        skeleton.radius || 7,
        0,
        Math.PI * 2,
      );
      context.fill();
      drawSkeletonDetails(context, skeleton);
    }
    drawHealthBar(context, skeleton, skeleton.radius || 7);
  });

  coins.forEach((coin) => {
    context.globalAlpha = Math.max(0, Math.min(1, coin.timeRemaining / 10));
    context.fillStyle = '#ffd700';
    context.shadowColor = '#ffec8b';
    context.shadowBlur = 12;
    context.beginPath();
    context.arc(coin.x, coin.y, 6, 0, Math.PI * 2);
    context.fill();
    context.shadowBlur = 0;
  });

  coinPickupEffects.forEach((effect) => {
    context.globalAlpha = Math.max(
      0,
      Math.min(1, effect.timeRemaining / 0.35),
    );
    context.strokeStyle = '#fff2a8';
    context.lineWidth = 3;
    context.beginPath();
    context.arc(effect.x, effect.y, 14, 0, Math.PI * 2);
    context.stroke();
  });

  recruits.forEach((recruit) => {
    if (recruit.isRare) {
      context.shadowColor = '#fff2a8';
      context.shadowBlur = 22;
      context.strokeStyle = '#ffd700';
      context.lineWidth = 2;
      context.beginPath();
      context.arc(recruit.x, recruit.y, (recruit.radius || 11) + 4, 0, Math.PI * 2);
      context.stroke();
    }
    const recruitSprite = getRecruitSprite(recruit, assets);
    if (!drawSprite(context, recruitSprite, recruit, { x: 0, y: 1 })) {
      context.fillStyle = recruit.color || '#ffffff';
      context.beginPath();
      context.arc(recruit.x, recruit.y, recruit.radius || 11, 0, Math.PI * 2);
      context.fill();
    }
    context.shadowBlur = 0;
    context.fillStyle = '#ffffff';
    context.font = '10px sans-serif';
    context.textAlign = 'center';
    context.fillText(recruit.name, recruit.x, recruit.y - 16);
  });

  particles.forEach((particle) => {
    context.globalAlpha = Math.max(
      0,
      Math.min(1, particle.timeRemaining / PARTICLE_LIFETIME),
    );
    context.fillStyle = particle.color;
    context.beginPath();
    context.arc(particle.x, particle.y, 3, 0, Math.PI * 2);
    context.fill();
  });

  floatingTexts.forEach((text) => {
    context.globalAlpha = Math.max(0, Math.min(1, text.timeRemaining / 0.8));
    context.fillStyle = text.color || '#ff4d4f';
    context.font = 'bold 12px sans-serif';
    context.textAlign = 'center';
    context.fillText(text.text, text.x, text.y);
  });
  context.globalAlpha = 1;
}
