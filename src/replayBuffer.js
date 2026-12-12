export function sampleReplayFrames(frames, timeSeconds, sampleIntervalSeconds = 0.1) {
  if (frames.length === 0) return null;
  const position = Math.max(0, Math.min(frames.length - 1, timeSeconds / sampleIntervalSeconds));
  const fromIndex = Math.floor(position);
  return { from: frames[fromIndex], to: frames[Math.min(fromIndex + 1, frames.length - 1)], alpha: position - fromIndex };
}

export class ReplayBuffer {
  constructor(sampleIntervalSeconds = 0.1, maxFrames = 151) {
    if (!(sampleIntervalSeconds > 0)) throw new RangeError('Sample interval must be positive.');
    if (!Number.isInteger(maxFrames) || maxFrames < 2) throw new RangeError('Replay buffer must hold at least two frames.');
    this.sampleIntervalSeconds = sampleIntervalSeconds;
    this.maxFrames = maxFrames;
    this.frames = [];
  }

  push(frame) {
    this.frames.push(frame);
    if (this.frames.length > this.maxFrames) this.frames.shift();
  }

  clear() {
    this.frames.length = 0;
  }

  toArray() {
    return this.frames.slice();
  }

  get length() {
    return this.frames.length;
  }

  get durationSeconds() {
    return Math.max(0, this.frames.length - 1) * this.sampleIntervalSeconds;
  }

  sample(timeSeconds) {
    return sampleReplayFrames(this.frames, timeSeconds, this.sampleIntervalSeconds);
  }
}
