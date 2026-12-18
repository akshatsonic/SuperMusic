/**
 * Pre-allocated stereo PCM ring buffer for capturing the live outro tail of the
 * currently playing track in memory (zero disk I/O, zero per-frame allocations)
 * so AudioEngine can smoothly crossfade/mashup Song A's outro over Song B's intro.
 */
export class StereoTailRingBuffer {
  private readonly left: Float32Array;
  private readonly right: Float32Array;
  private writeIndex = 0;
  private filledSamples = 0;

  constructor(
    public readonly sampleRate: number,
    durationSec = 3.0
  ) {
    const capacity = Math.max(1024, Math.round(sampleRate * durationSec));
    this.left = new Float32Array(capacity);
    this.right = new Float32Array(capacity);
  }

  get capacity(): number {
    return this.left.length;
  }

  get availableSamples(): number {
    return this.filledSamples;
  }

  clear(): void {
    this.left.fill(0);
    this.right.fill(0);
    this.writeIndex = 0;
    this.filledSamples = 0;
  }

  push(inL: Float32Array, inR: Float32Array): void {
    const n = Math.min(inL.length, inR.length);
    if (n === 0) return;

    const cap = this.left.length;
    if (n >= cap) {
      // Input chunk larger than ring: keep only the tail
      const start = n - cap;
      this.left.set(inL.subarray(start, n), 0);
      this.right.set(inR.subarray(start, n), 0);
      this.writeIndex = 0;
      this.filledSamples = cap;
      return;
    }

    const firstPart = Math.min(n, cap - this.writeIndex);
    this.left.set(inL.subarray(0, firstPart), this.writeIndex);
    this.right.set(inR.subarray(0, firstPart), this.writeIndex);

    const remaining = n - firstPart;
    if (remaining > 0) {
      this.left.set(inL.subarray(firstPart, n), 0);
      this.right.set(inR.subarray(firstPart, n), 0);
    }

    this.writeIndex = (this.writeIndex + n) % cap;
    this.filledSamples = Math.min(cap, this.filledSamples + n);
  }

  /**
   * Extracts the most recent `requestedSec` of stereo audio in chronological order,
   * applying an overlap-add cosine loop splice so looping the outro tail produces
   * zero clicks or stutters. Returns `null` if audio is too short or silent.
   */
  extractSeamlessTail(
    requestedSec = 2.4,
    spliceSec = 0.22
  ): {
    left: Float32Array<ArrayBuffer>;
    right: Float32Array<ArrayBuffer>;
    rms: number;
  } | null {
    const cap = this.left.length;
    const desired = Math.min(
      this.filledSamples,
      Math.round(this.sampleRate * requestedSec)
    );
    const minSamples = Math.round(this.sampleRate * 0.6);
    if (desired < minSamples) return null;

    const rawL = new Float32Array(desired);
    const rawR = new Float32Array(desired);

    const startIdx = (this.writeIndex - desired + cap) % cap;
    const firstPart = Math.min(desired, cap - startIdx);
    rawL.set(this.left.subarray(startIdx, startIdx + firstPart), 0);
    rawR.set(this.right.subarray(startIdx, startIdx + firstPart), 0);

    const secondPart = desired - firstPart;
    if (secondPart > 0) {
      rawL.set(this.left.subarray(0, secondPart), firstPart);
      rawR.set(this.right.subarray(0, secondPart), firstPart);
    }

    // Measure RMS loudness so we never mashup a dead-silent outro
    let energy = 0;
    for (let i = 0; i < desired; i += 4) {
      const l = rawL[i] ?? 0;
      const r = rawR[i] ?? 0;
      energy += 0.5 * (l * l + r * r);
    }
    const rms = Math.sqrt(energy / Math.max(1, Math.ceil(desired / 4)));
    if (rms < 0.012) return null;

    // Crossfade the first `spliceSamples` with the final `spliceSamples`
    // so when the buffer loops under the incoming song, the seam is click-free.
    const spliceSamples = Math.min(
      Math.floor(desired * 0.25),
      Math.round(this.sampleRate * spliceSec)
    );
    const outLen = desired - spliceSamples;
    if (outLen < minSamples) {
      return { left: rawL, right: rawR, rms };
    }

    const outL = new Float32Array(outLen);
    const outR = new Float32Array(outLen);

    for (let i = 0; i < outLen; i++) {
      outL[i] = rawL[i] ?? 0;
      outR[i] = rawR[i] ?? 0;
    }

    for (let i = 0; i < spliceSamples; i++) {
      const t = i / Math.max(1, spliceSamples - 1);
      // Equal-power fade-in of start + fade-out of tail
      const wStart = Math.sin(t * Math.PI * 0.5);
      const wTail = Math.cos(t * Math.PI * 0.5);
      outL[i] = (rawL[i] ?? 0) * wStart + (rawL[outLen + i] ?? 0) * wTail;
      outR[i] = (rawR[i] ?? 0) * wStart + (rawR[outLen + i] ?? 0) * wTail;
    }

    return { left: outL, right: outR, rms };
  }
}

/**
 * Computes equal-power crossfade lead time (when to trigger the next track so
 * Song A's outro tail overlaps seamlessly with Song B's intro).
 */
export function computeMashupTriggerLeadSec(
  duration: number,
  fadeDurationSec: number
): number {
  if (!Number.isFinite(duration) || duration <= 12) return 0;
  const clamped = Math.max(1.5, Math.min(8, fadeDurationSec));
  // Trigger next track slightly ahead of the end so Song A's outro + echo tail
  // overlaps smoothly right across Song B's intro without cutting off lyrics too early.
  return Math.min(clamped * 0.85, duration * 0.12);
}
