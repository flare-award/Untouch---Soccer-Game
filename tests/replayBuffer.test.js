import test from 'node:test';
import assert from 'node:assert/strict';
import { ReplayBuffer, sampleReplayFrames } from '../src/replayBuffer.js';

test('replay buffer retains a bounded rolling window', () => {
  const buffer = new ReplayBuffer(0.1, 3);
  [1, 2, 3, 4].forEach((frame) => buffer.push(frame));
  assert.deepEqual(buffer.toArray(), [2, 3, 4]);
  assert.equal(buffer.durationSeconds, 0.2);
});

test('playback samples clamp at the ends and interpolate between snapshots', () => {
  const frames = [{ x: 0 }, { x: 10 }, { x: 20 }];
  assert.deepEqual(sampleReplayFrames(frames, -1), { from: frames[0], to: frames[1], alpha: 0 });
  assert.deepEqual(sampleReplayFrames(frames, 0.05), { from: frames[0], to: frames[1], alpha: 0.5 });
  assert.deepEqual(sampleReplayFrames(frames, 4), { from: frames[2], to: frames[2], alpha: 0 });
  assert.equal(sampleReplayFrames([], 0), null);
});

test('replay buffer rejects invalid capacity and sample intervals', () => {
  assert.throws(() => new ReplayBuffer(0, 10), RangeError);
  assert.throws(() => new ReplayBuffer(0.1, 1), RangeError);
});
