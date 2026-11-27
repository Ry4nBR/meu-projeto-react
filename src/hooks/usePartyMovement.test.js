import { act, fireEvent, render, screen } from '@testing-library/react';
import {
  getFollowerTargetDistance,
  getPositionAtDistance,
  usePartyMovement,
} from './usePartyMovement';
import { usePlayerDirection } from './usePlayerDirection';

function PartyHarness() {
  const direction = usePlayerDirection();
  const party = usePartyMovement(direction);

  return (
    <output aria-label="party">
      {JSON.stringify(party)}
    </output>
  );
}

let scheduledFrame;
let nextFrameId;
let lastFrameTimestamp;

beforeEach(() => {
  nextFrameId = 0;
  lastFrameTimestamp = null;
  jest.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
    scheduledFrame = callback;
    nextFrameId += 1;
    return nextFrameId;
  });
  jest.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {});
});

afterEach(() => {
  jest.restoreAllMocks();
});

function advanceTo(timestamp) {
  if (lastFrameTimestamp === null) {
    lastFrameTimestamp = timestamp;
    act(() => scheduledFrame(timestamp));
    return;
  }

  while (lastFrameTimestamp < timestamp) {
    lastFrameTimestamp = Math.min(lastFrameTimestamp + 50, timestamp);
    act(() => scheduledFrame(lastFrameTimestamp));
  }
}

test('moves the leader at constant speed and follows its position history at fixed spacing', () => {
  render(<PartyHarness />);
  advanceTo(0);
  advanceTo(1000);

  const party = JSON.parse(screen.getByLabelText('party').textContent);

  expect(party.leader.x).toBeCloseTo(520, 3);
  expect(party.leader.y).toBeCloseTo(300, 3);
  expect(party.followers).toHaveLength(4);
  expect(party.followers[0].x).toBeCloseTo(488, 3);
  expect(party.followers[1].x).toBeCloseTo(456, 3);
  expect(party.followers[2].x).toBeCloseTo(424, 3);
  expect(party.followers[3].x).toBeCloseTo(392, 3);
  expect(party.followers.every((follower) => follower.y === 300)).toBe(true);
});

test('records turns in the position history for followers to trace', () => {
  render(<PartyHarness />);
  advanceTo(0);
  advanceTo(1000);
  fireEvent.keyDown(window, { key: 'ArrowDown' });
  advanceTo(2000);

  const party = JSON.parse(screen.getByLabelText('party').textContent);

  expect(party.direction).toEqual({ x: 0, y: 1 });
  expect(party.leader.x).toBeCloseTo(520, 3);
  expect(party.leader.y).toBeCloseTo(420, 3);
  expect(
    party.positionHistory.some(
      (position) => position.x === 520 && position.y === 300,
    ),
  ).toBe(true);
});

test('uses fixed distance offsets and keeps the party on the same path through turns', () => {
  expect(getFollowerTargetDistance(123, 0, 32)).toBe(91);
  expect(getFollowerTargetDistance(123, 3, 32)).toBe(-5);
  expect(
    getPositionAtDistance(
      [
        { distance: 0, x: 0, y: 0 },
        { distance: 50, x: 50, y: 0 },
        { distance: 100, x: 50, y: 50 },
      ],
      75,
    ),
  ).toEqual({ x: 50, y: 25 });

  render(<PartyHarness />);
  advanceTo(0);
  advanceTo(333);
  advanceTo(666);
  fireEvent.keyDown(window, { key: 'ArrowDown' });
  advanceTo(999);
  advanceTo(1332);

  const party = JSON.parse(screen.getByLabelText('party').textContent);

  expect(party.leader.x).toBeLessThan(500);
  expect(party.leader.y).toBeGreaterThan(300);
  party.followers.forEach((follower, index) => {
    expect({ x: follower.x, y: follower.y }).toEqual(
      getPositionAtDistance(
        party.positionHistory,
        getFollowerTargetDistance(
          party.distanceTravelled,
          index,
          32,
        ),
      ),
    );
  });
});
