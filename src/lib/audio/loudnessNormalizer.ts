export interface NormalizerConfig {
  targetRms: number;
  noiseFloorRms: number;
  minGain: number;
  maxGain: number;
  attackAlpha: number;
  releaseAlpha: number;
}

export const DEFAULT_NORMALIZER_CONFIG: NormalizerConfig = {
  targetRms: 0.21, // ~ -13.5 dBFS / perceptual -14 LUFS feel
  noiseFloorRms: 0.012,
  minGain: 0.65,
  maxGain: 2.1,
  attackAlpha: 0.35, // pull down loud tracks quickly
  releaseAlpha: 0.06, // swell quiet tracks gently without pumping
};

export function computeByteTimeDomainRms(
  samples: ArrayLike<number>
): number {
  const len = samples.length;
  if (len === 0) return 0;
  let sumSq = 0;
  for (let i = 0; i < len; i++) {
    const centered = ((samples[i] ?? 128) - 128) / 128;
    sumSq += centered * centered;
  }
  return Math.sqrt(sumSq / len);
}

export function stepNormalizerGain(
  currentGain: number,
  measuredRms: number,
  enabled: boolean,
  config: NormalizerConfig = DEFAULT_NORMALIZER_CONFIG
): number {
  if (!enabled) return 1;
  if (!Number.isFinite(measuredRms) || measuredRms < config.noiseFloorRms) {
    // Do not boost silence or quiet intros; relax slowly toward unity
    return currentGain + (1 - currentGain) * config.releaseAlpha;
  }

  const desiredRaw = config.targetRms / measuredRms;
  const desired = Math.max(config.minGain, Math.min(config.maxGain, desiredRaw));
  const alpha =
    desired < currentGain ? config.attackAlpha : config.releaseAlpha;
  return currentGain + (desired - currentGain) * alpha;
}

export function gainToDecibels(gain: number): number {
  if (!Number.isFinite(gain) || gain <= 0) return -60;
  return Math.round(20 * Math.log10(gain) * 10) / 10;
}
