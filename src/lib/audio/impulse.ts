/**
 * Generates a lush stereo hall reverb impulse response procedurally using
 * exponentially decaying white noise with gentle high-frequency damping.
 */
export function createSyntheticImpulseResponse(
  ctx: AudioContext,
  durationSec = 2.6,
  decay = 2.8
): AudioBuffer {
  const sampleRate = ctx.sampleRate;
  const length = Math.max(1, Math.floor(sampleRate * durationSec));
  const impulse = ctx.createBuffer(2, length, sampleRate);

  for (let ch = 0; ch < 2; ch++) {
    const channelData = impulse.getChannelData(ch);
    let lp = 0;
    for (let i = 0; i < length; i++) {
      const t = i / length;
      const env = Math.pow(1 - t, decay);
      const white = Math.random() * 2 - 1;
      // Gentle one-pole low-pass so tail sounds warm like a real acoustic hall
      lp = lp * 0.45 + white * 0.55;
      channelData[i] = lp * env;
    }
  }

  return impulse;
}
