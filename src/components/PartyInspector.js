import { memo } from 'react';

const noop = () => {};

export function getClassIcon(classType) {
  switch (classType) {
    case 'warrior':
      return '⚔️';
    case 'ice-witch':
      return '❄️';
    case 'druid':
      return '🌿';
    case 'wind-mage':
      return '🌪️';
    case 'necromancer':
      return '💀';
    case 'golden-paladin':
      return '👑';
    default:
      return '🛡️';
  }
}

function sameMemberHealth(previous, next) {
  const previousHp = previous.hp ?? 100;
  const nextHp = next.hp ?? 100;
  const previousMaxHp = previous.maxHp ?? 100;
  const nextMaxHp = next.maxHp ?? 100;
  const previousPercent = Math.round((previousHp / previousMaxHp) * 100);
  const nextPercent = Math.round((nextHp / nextMaxHp) * 100);

  return (
    Math.ceil(previousHp) === Math.ceil(nextHp) &&
    previousMaxHp === nextMaxHp &&
    previousPercent === nextPercent
  );
}

export function arePartyInspectorPropsEqual(previous, next) {
  const previousFollowers = previous.followers || [];
  const nextFollowers = next.followers || [];
  if (
    previous.maxPartySlots !== next.maxPartySlots ||
    previous.coins !== next.coins ||
    previous.slotUpgradeCost !== next.slotUpgradeCost ||
    previous.onSlotUpgrade !== next.onSlotUpgrade ||
    previous.isPaused !== next.isPaused ||
    previous.isGameOver !== next.isGameOver ||
    Boolean(previous.leader) !== Boolean(next.leader) ||
    previousFollowers.length !== nextFollowers.length
  ) {
    return false;
  }

  if (
    previous.leader &&
    !sameMemberHealth(previous.leader, next.leader)
  ) {
    return false;
  }

  return previousFollowers.every((follower, index) => {
    const nextFollower = nextFollowers[index];
    return (
      follower.id === nextFollower.id &&
      follower.name === nextFollower.name &&
      follower.classType === nextFollower.classType &&
      sameMemberHealth(follower, nextFollower)
    );
  });
}

export const PartyInspector = memo(function PartyInspector({
  leader,
  followers = [],
  maxPartySlots = 7,
  coins = 0,
  slotUpgradeCost = 50,
  onSlotUpgrade = noop,
  isPaused = false,
  isGameOver = false,
}) {
  const currentSlots = followers.length + (leader ? 1 : 0);
  const canBuySlot = coins >= slotUpgradeCost && !isPaused && !isGameOver;

  return (
    <aside className="party-inspector" aria-label="Painel da Fila">
      <div className="party-inspector-header">
        <h2>Painel da Fila</h2>
        <span className="party-slot-count">
          {currentSlots}/{maxPartySlots}
        </span>
      </div>

      <ul className="party-member-list">
        {leader && (
          <li className="party-member-card leader" key="leader">
            <span className="member-icon" role="img" aria-label="Líder">
              ⚔️
            </span>
            <div className="member-details">
              <div className="member-header">
                <span className="member-name">Guerreiro (Líder)</span>
                <span className="member-hp-text">
                  {Math.ceil(leader.hp)}/{leader.maxHp}
                </span>
              </div>
              <div className="member-hp-track">
                <div
                  className="member-hp-fill"
                  style={{
                    width: `${Math.max(0, Math.min(100, Math.round((leader.hp / leader.maxHp) * 100)))}%`,
                  }}
                />
              </div>
            </div>
          </li>
        )}

        {followers.map((follower) => {
          const hp = follower.hp ?? 100;
          const maxHp = follower.maxHp ?? 100;
          const icon = getClassIcon(follower.classType);
          return (
            <li className="party-member-card" key={follower.id}>
              <span className="member-icon" role="img" aria-label={follower.name || follower.classType}>
                {icon}
              </span>
              <div className="member-details">
                <div className="member-header">
                  <span className="member-name">{follower.name || follower.classType}</span>
                  <span className="member-hp-text">
                    {Math.ceil(hp)}/{maxHp}
                  </span>
                </div>
                <div className="member-hp-track">
                  <div
                    className="member-hp-fill"
                    style={{
                      width: `${Math.max(0, Math.min(100, Math.round((hp / maxHp) * 100)))}%`,
                    }}
                  />
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      <div className="party-inspector-footer">
        <button
          type="button"
          className="quick-slot-button"
          disabled={!canBuySlot}
          onClick={onSlotUpgrade}
        >
          +1 Slot ({slotUpgradeCost} moedas)
        </button>
      </div>
    </aside>
  );
}, arePartyInspectorPropsEqual);

export default PartyInspector;
