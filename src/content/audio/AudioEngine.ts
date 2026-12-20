import {
  StereoTailRingBuffer,
  computeMashupTriggerLeadSec,
} from '../../lib/audio/crossfadeRingBuffer';
import { createSyntheticImpulseResponse } from '../../lib/audio/impulse';
import {
  computeByteTimeDomainRms,
  gainToDecibels,
  stepNormalizerGain,
} from '../../lib/audio/loudnessNormalizer';
import { computeTrackFadeGain } from '../../lib/audio/trackFadeCurve';
import {
  PITCH_MOD_BUFFER_LENGTH,
  type PitchDirection,
  buildPitchModChannels,
  clampPitchSemitones,
  computePitchModPlaybackRate,
} from '../../lib/audio/pitchShifter';
import { EQ_BAND_FREQUENCIES } from '../../shared/defaults';
import { useSuperMusicStore } from '../../shared/store';
import {
  executePlayerCommand,
  getVideoElement,
  isAdPlaying,
  isRepeatOneActive,
} from '../dom/ytmSelectors';

export class AudioEngine {
  private ctx: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private beatAnalyser: AnalyserNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private filters: BiquadFilterNode[] = [];

  // Dual-tap Hann-windowed real-time Pitch Shifter (fully bypassed at 0 st)
  private pitchInput: GainNode | null = null;
  private pitchOutput: GainNode | null = null;
  private pitchDryGain: GainNode | null = null;
  private pitchWetGain: GainNode | null = null;
  private pitchDelayA: DelayNode | null = null;
  private pitchDelayB: DelayNode | null = null;
  private pitchGainA: GainNode | null = null;
  private pitchGainB: GainNode | null = null;
  private pitchModSplitter: ChannelSplitterNode | null = null;
  private pitchModUpBuffer: AudioBuffer | null = null;
  private pitchModDownBuffer: AudioBuffer | null = null;
  private pitchModSource: AudioBufferSourceNode | null = null;
  private pitchModDirection: PitchDirection | null = null;
  private pitchStopTimerId: number | null = null;

  // Mid/Side Stereo Width matrix (4 GainNodes)
  private widthLL: GainNode | null = null;
  private widthRL: GainNode | null = null;
  private widthLR: GainNode | null = null;
  private widthRR: GainNode | null = null;

  // Reverb wet/dry bus
  private dryGain: GainNode | null = null;
  private wetGain: GainNode | null = null;
  private convolver: ConvolverNode | null = null;

  // Smart Loudness Normalizer pre-limiter makeup gain
  private normalizerGain: GainNode | null = null;
  private currentNormGain = 1;
  private normTimerId: number | null = null;
  private normSampleBuf = new Uint8Array(1024);

  // Dedicated transition gain for smooth track fade-in / fade-out (never fights user volume slider)
  private transitionGain: GainNode | null = null;
  private fadeTimerId: number | null = null;
  private lastAppliedFadeGain = 1;

  // Live stereo tail capture + DJ Mashup Crossfade deck (100% in-memory RAM)
  private tailRing: StereoTailRingBuffer | null = null;
  private tailCaptureNode: ScriptProcessorNode | null = null;
  private tailSilentSink: GainNode | null = null;
  private activeTailCleanup: (() => void) | null = null;
  private lastMashupTrackKey = '';
  private lastMashupTriggerAt = 0;

  private connectedElements = new WeakMap<
    HTMLVideoElement,
    MediaElementAudioSourceNode
  >();
  private currentVideo: HTMLVideoElement | null = null;
  private unsubStore: (() => void) | null = null;
  private pollId: number | null = null;
  private resumeHandler: (() => void) | null = null;
  private hasUserGesture = false;

  start(): void {
    this.syncAudioGraph();

    this.unsubStore = useSuperMusicStore.subscribe((state, prevState) => {
      if (
        state.settings.visualizer.enabled !==
          prevState.settings.visualizer.enabled ||
        state.settings.audio !== prevState.settings.audio ||
        state.settings.theme.beatReactive !==
          prevState.settings.theme.beatReactive ||
        state.stageOpen !== prevState.stageOpen ||
        state.settings.stage.backgroundMode !==
          prevState.settings.stage.backgroundMode ||
        state.settings.stage.artworkBeatBounce !==
          prevState.settings.stage.artworkBeatBounce
      ) {
        this.syncAudioGraph();
      }
    });

    this.pollId = window.setInterval(() => {
      this.applyPlaybackRateToVideo();
      if (this.shouldBeAttached()) {
        this.ensureAttached();
      }
    }, 1500);

    this.resumeHandler = () => {
      const wasFirstGesture = !this.hasUserGesture;
      this.hasUserGesture = true;
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      if (wasFirstGesture && this.shouldBeAttached()) {
        this.ensureAttached();
      }
    };
    window.addEventListener('pointerdown', this.resumeHandler, {
      passive: true,
    });
    window.addEventListener('keydown', this.resumeHandler, { passive: true });
  }

  destroy(): void {
    this.unsubStore?.();
    this.stopPitchModulator(true);
    this.stopActiveMashupTail();
    if (this.tailCaptureNode) {
      this.tailCaptureNode.onaudioprocess = null;
      try {
        this.tailCaptureNode.disconnect();
      } catch {
        // Ignore disconnect errors
      }
      this.tailCaptureNode = null;
    }
    if (this.tailSilentSink) {
      try {
        this.tailSilentSink.disconnect();
      } catch {
        // Ignore disconnect errors
      }
      this.tailSilentSink = null;
    }
    this.tailRing?.clear();
    if (this.pollId !== null) {
      window.clearInterval(this.pollId);
    }
    if (this.normTimerId !== null) {
      window.clearInterval(this.normTimerId);
      this.normTimerId = null;
    }
    if (this.fadeTimerId !== null) {
      window.clearInterval(this.fadeTimerId);
      this.fadeTimerId = null;
    }
    if (this.resumeHandler) {
      window.removeEventListener('pointerdown', this.resumeHandler);
      window.removeEventListener('keydown', this.resumeHandler);
    }
  }

  /**
   * Synchronously ensures AudioContext attachment and resumes playback graph
   * inside user-gesture handlers.
   */
  wake(): void {
    this.hasUserGesture = true;
    if (this.shouldBeAttached()) {
      this.ensureAttached();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  isActive(): boolean {
    return this.analyser !== null && this.ctx?.state === 'running';
  }

  getSampleRate(): number {
    return this.ctx?.sampleRate ?? 48000;
  }

  getFrequencyBinCount(): number {
    return this.analyser?.frequencyBinCount ?? 1024;
  }

  getBeatBinCount(): number {
    return this.beatAnalyser?.frequencyBinCount ?? 512;
  }

  getFrequencyData(target: Uint8Array<ArrayBuffer>): boolean {
    if (!this.analyser) return false;
    this.analyser.getByteFrequencyData(target);
    return true;
  }

  getTimeDomainData(target: Uint8Array<ArrayBuffer>): boolean {
    if (!this.analyser) return false;
    this.analyser.getByteTimeDomainData(target);
    return true;
  }

  getBeatFrequencyData(target: Uint8Array<ArrayBuffer>): boolean {
    if (!this.beatAnalyser) return false;
    this.beatAnalyser.getByteFrequencyData(target);
    return true;
  }

  getBeatTimeDomainData(target: Uint8Array<ArrayBuffer>): boolean {
    if (!this.beatAnalyser) return false;
    this.beatAnalyser.getByteTimeDomainData(target);
    return true;
  }

  private shouldBeAttached(): boolean {
    const state = useSuperMusicStore.getState();
    const { visualizer, audio, stage, theme } = state.settings;

    const stageNeedsAudio =
      state.stageOpen &&
      (stage.artworkBeatBounce ||
        stage.backgroundMode === 'beat-heat' ||
        stage.backgroundMode === 'aurora-pulse' ||
        stage.backgroundMode === 'vinyl-ember' ||
        stage.backgroundMode === 'oled-void');

    const video = getVideoElement();
    const isPlaying = Boolean(video && !video.paused && !video.ended);
    const pageBeatNeedsAudio =
      theme.beatReactive &&
      theme.active !== 'off' &&
      (this.hasUserGesture || isPlaying);

    const fadeNeedsAudio =
      audio.fadeEnabled && (this.hasUserGesture || isPlaying);

    return (
      visualizer.enabled ||
      stageNeedsAudio ||
      pageBeatNeedsAudio ||
      fadeNeedsAudio ||
      audio.eqEnabled ||
      audio.normalize ||
      Math.abs(audio.pitchSemitones) >= 0.01 ||
      audio.reverbMix > 0.01 ||
      Math.abs(audio.stereoWidth - 1) > 0.02
    );
  }

  private applyPlaybackRateToVideo(): void {
    const video = getVideoElement();
    if (!video) return;
    const { playbackRate, preservesPitch } =
      useSuperMusicStore.getState().settings.audio;

    const clampedRate = Math.max(0.5, Math.min(2.0, playbackRate));
    if (Math.abs(video.playbackRate - clampedRate) > 0.005) {
      video.playbackRate = clampedRate;
    }
    const media = video as HTMLVideoElement & {
      mozPreservesPitch?: boolean;
      webkitPreservesPitch?: boolean;
    };
    if ('preservesPitch' in media && media.preservesPitch !== preservesPitch) {
      media.preservesPitch = preservesPitch;
    }
    if (
      'mozPreservesPitch' in media &&
      media.mozPreservesPitch !== preservesPitch
    ) {
      media.mozPreservesPitch = preservesPitch;
    }
    if (
      'webkitPreservesPitch' in media &&
      media.webkitPreservesPitch !== preservesPitch
    ) {
      media.webkitPreservesPitch = preservesPitch;
    }
  }

  private syncAudioGraph(): void {
    this.applyPlaybackRateToVideo();
    const { audio } = useSuperMusicStore.getState().settings;

    if (this.shouldBeAttached()) {
      this.ensureAttached();
    }

    this.syncPitchShifter(audio.pitchSemitones);

    if (this.filters.length === 10) {
      this.filters.forEach((filter, idx) => {
        const targetGain = audio.eqEnabled ? (audio.bands[idx] ?? 0) : 0;
        if (this.ctx) {
          filter.gain.setTargetAtTime(targetGain, this.ctx.currentTime, 0.02);
        } else {
          filter.gain.value = targetGain;
        }
      });
    }

    if (
      this.ctx &&
      this.widthLL &&
      this.widthRL &&
      this.widthLR &&
      this.widthRR
    ) {
      const w = Math.max(0, Math.min(2, audio.stereoWidth));
      const same = 0.5 * (1 + w);
      const cross = 0.5 * (1 - w);
      const now = this.ctx.currentTime;
      this.widthLL.gain.setTargetAtTime(same, now, 0.02);
      this.widthRR.gain.setTargetAtTime(same, now, 0.02);
      this.widthRL.gain.setTargetAtTime(cross, now, 0.02);
      this.widthLR.gain.setTargetAtTime(cross, now, 0.02);
    }

    if (this.ctx && this.dryGain && this.wetGain) {
      const mix = Math.max(0, Math.min(0.85, audio.reverbMix));
      const now = this.ctx.currentTime;
      this.dryGain.gain.setTargetAtTime(1 - mix * 0.4, now, 0.03);
      this.wetGain.gain.setTargetAtTime(mix * 0.85, now, 0.03);
    }

    if (this.compressor && this.ctx) {
      const now = this.ctx.currentTime;
      if (audio.normalize) {
        // Gentle true-peak safety limiter so boosting quiet tracks never clips
        this.compressor.threshold.setTargetAtTime(-3, now, 0.02);
        this.compressor.knee.setTargetAtTime(6, now, 0.02);
        this.compressor.ratio.setTargetAtTime(12, now, 0.02);
        this.compressor.attack.setTargetAtTime(0.002, now, 0.02);
        this.compressor.release.setTargetAtTime(0.18, now, 0.02);
      } else {
        this.compressor.threshold.setTargetAtTime(0, now, 0.02);
        this.compressor.ratio.setTargetAtTime(1, now, 0.02);
      }
    }

    this.syncNormalizerLoop();
    this.syncFadeLoop();
  }

  private stopPitchModulator(immediate: boolean): void {
    if (this.pitchStopTimerId !== null) {
      window.clearTimeout(this.pitchStopTimerId);
      this.pitchStopTimerId = null;
    }
    const teardown = () => {
      this.pitchStopTimerId = null;
      if (this.pitchModSource) {
        try {
          this.pitchModSource.stop();
        } catch {
          // Ignore if already stopped
        }
        try {
          this.pitchModSource.disconnect();
        } catch {
          // Ignore disconnect errors
        }
        this.pitchModSource = null;
        this.pitchModDirection = null;
      }
    };
    if (immediate) {
      teardown();
    } else if (this.pitchModSource) {
      this.pitchStopTimerId = window.setTimeout(teardown, 140);
    }
  }

  private syncPitchShifter(rawSemitones: number): void {
    if (!this.ctx || !this.pitchDryGain || !this.pitchWetGain || !this.pitchModSplitter) {
      return;
    }
    const semitones = clampPitchSemitones(rawSemitones);
    const now = this.ctx.currentTime;

    if (semitones === 0) {
      this.pitchDryGain.gain.setTargetAtTime(1, now, 0.02);
      this.pitchWetGain.gain.setTargetAtTime(0, now, 0.02);
      this.stopPitchModulator(false);
      return;
    }

    if (this.pitchStopTimerId !== null) {
      window.clearTimeout(this.pitchStopTimerId);
      this.pitchStopTimerId = null;
    }

    const direction: PitchDirection = semitones > 0 ? 'up' : 'down';
    const modRate = computePitchModPlaybackRate(
      semitones,
      this.ctx.sampleRate,
      PITCH_MOD_BUFFER_LENGTH
    );

    if (!this.pitchModSource || this.pitchModDirection !== direction) {
      this.stopPitchModulator(true);
      const buffer =
        direction === 'up' ? this.pitchModUpBuffer : this.pitchModDownBuffer;
      if (!buffer) return;
      const src = this.ctx.createBufferSource();
      src.buffer = buffer;
      src.loop = true;
      src.channelCount = 4;
      src.channelCountMode = 'explicit';
      src.channelInterpretation = 'discrete';
      src.playbackRate.setValueAtTime(modRate, now);
      src.connect(this.pitchModSplitter);
      src.start(now);
      this.pitchModSource = src;
      this.pitchModDirection = direction;
    } else {
      this.pitchModSource.playbackRate.setTargetAtTime(modRate, now, 0.015);
    }

    this.pitchDryGain.gain.setTargetAtTime(0, now, 0.02);
    this.pitchWetGain.gain.setTargetAtTime(1, now, 0.02);
  }

  private syncNormalizerLoop(): void {
    const { normalize } = useSuperMusicStore.getState().settings.audio;

    if (!normalize) {
      if (this.normTimerId !== null) {
        window.clearInterval(this.normTimerId);
        this.normTimerId = null;
      }
      this.currentNormGain = 1;
      if (this.ctx && this.normalizerGain) {
        this.normalizerGain.gain.setTargetAtTime(1, this.ctx.currentTime, 0.05);
      }
      useSuperMusicStore.getState().setNormalizerGainDb(0);
      return;
    }

    if (this.normTimerId === null) {
      this.normTimerId = window.setInterval(() => {
        this.updateSmartNormalizer();
      }, 180);
    }
  }

  private updateSmartNormalizer(): void {
    if (!this.ctx || !this.normalizerGain || !this.beatAnalyser) return;
    const { normalize } = useSuperMusicStore.getState().settings.audio;
    if (!normalize) return;

    const video = getVideoElement();
    if (!video || video.paused || video.ended || isAdPlaying()) return;

    if (this.normSampleBuf.length !== this.beatAnalyser.fftSize) {
      this.normSampleBuf = new Uint8Array(this.beatAnalyser.fftSize);
    }
    this.beatAnalyser.getByteTimeDomainData(this.normSampleBuf);
    const rms = computeByteTimeDomainRms(this.normSampleBuf);

    // Compensate for current applied normalizer gain so we estimate pre-gain loudness
    const preGainRms = rms / Math.max(0.5, this.currentNormGain);
    this.currentNormGain = stepNormalizerGain(
      this.currentNormGain,
      preGainRms,
      true
    );

    this.normalizerGain.gain.setTargetAtTime(
      this.currentNormGain,
      this.ctx.currentTime,
      0.14
    );
    const db = gainToDecibels(this.currentNormGain);
    if (Math.abs(db - useSuperMusicStore.getState().normalizerGainDb) >= 0.3) {
      useSuperMusicStore.getState().setNormalizerGainDb(db);
    }
  }

  private syncFadeLoop(): void {
    const { fadeEnabled } = useSuperMusicStore.getState().settings.audio;

    if (!fadeEnabled) {
      if (this.fadeTimerId !== null) {
        window.clearInterval(this.fadeTimerId);
        this.fadeTimerId = null;
      }
      if (this.ctx && this.transitionGain) {
        this.lastAppliedFadeGain = 1;
        this.transitionGain.gain.setTargetAtTime(1, this.ctx.currentTime, 0.04);
      }
      return;
    }

    if (this.fadeTimerId === null) {
      this.fadeTimerId = window.setInterval(() => {
        this.updateTrackFade();
      }, 75);
    }
    this.updateTrackFade();
  }

  private stopActiveMashupTail(): void {
    if (this.activeTailCleanup) {
      this.activeTailCleanup();
      this.activeTailCleanup = null;
    }
  }

  /**
   * Launches an independent Web Audio DJ Mashup tail from the live RAM stereo ring
   * buffer (warm club low-pass filter sweep + stereo echo tail) that plays right over
   * the incoming next song's fade-in with zero silence gap.
   */
  private launchMashupTail(fadeDurationSec: number, isManualSkip = false): boolean {
    if (!this.ctx || !this.tailRing) return false;

    const tail = this.tailRing.extractSeamlessTail(
      isManualSkip ? 1.5 : 2.4,
      0.22
    );
    if (!tail) return false;

    this.stopActiveMashupTail();

    const ctx = this.ctx;
    const now = ctx.currentTime;
    const overlapSec = isManualSkip
      ? Math.min(2.0, Math.max(1.2, fadeDurationSec * 0.55))
      : Math.max(2.0, Math.min(8.5, fadeDurationSec * 1.15));

    const buffer = ctx.createBuffer(2, tail.left.length, ctx.sampleRate);
    buffer.copyToChannel(tail.left, 0);
    buffer.copyToChannel(tail.right, 1);

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;

    // Warm DJ low-pass filter sweep (14kHz -> 650Hz) so Song A's outro sits warmly underneath Song B's intro
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.value = 1.1;
    filter.frequency.setValueAtTime(14000, now);
    filter.frequency.exponentialRampToValueAtTime(650, now + overlapSec);

    // Equal-power smooth fade-out gain envelope
    const tailGain = ctx.createGain();
    const peakGain = isManualSkip ? 0.72 : 0.92;
    tailGain.gain.setValueAtTime(peakGain, now);
    tailGain.gain.setValueAtTime(peakGain, now + 0.04);
    tailGain.gain.exponentialRampToValueAtTime(0.001, now + overlapSec);

    // Subtle stereo echo tail so the outro dissolves musically into Song B
    const delay = ctx.createDelay(1.0);
    delay.delayTime.value = 0.28;
    const feedback = ctx.createGain();
    feedback.gain.value = 0.36;
    const echoWet = ctx.createGain();
    echoWet.gain.value = 0.34;

    source.connect(filter);
    filter.connect(tailGain);
    tailGain.connect(ctx.destination);

    tailGain.connect(delay);
    delay.connect(feedback);
    feedback.connect(delay);
    delay.connect(echoWet);
    echoWet.connect(ctx.destination);

    let cleaned = false;
    const cleanup = () => {
      if (cleaned) return;
      cleaned = true;
      try {
        source.stop();
      } catch {
        // Ignore if already stopped
      }
      for (const node of [source, filter, tailGain, delay, feedback, echoWet]) {
        try {
          node.disconnect();
        } catch {
          // Ignore disconnect errors
        }
      }
      if (this.activeTailCleanup === cleanup) {
        this.activeTailCleanup = null;
      }
    };

    this.activeTailCleanup = cleanup;
    source.onended = cleanup;

    try {
      source.start(now);
      source.stop(now + overlapSec + 0.75);
      return true;
    } catch {
      cleanup();
      return false;
    }
  }

  private updateTrackFade(): void {
    if (!this.ctx || !this.transitionGain) return;

    const state = useSuperMusicStore.getState();
    const { fadeEnabled, fadeDurationSec, mashupCrossfade } =
      state.settings.audio;
    if (!fadeEnabled) {
      if (this.lastAppliedFadeGain !== 1) {
        this.lastAppliedFadeGain = 1;
        this.transitionGain.gain.setTargetAtTime(1, this.ctx.currentTime, 0.04);
      }
      return;
    }

    const video = getVideoElement();
    if (!video) return;

    const adActive = isAdPlaying();

    // Auto-trigger DJ Mashup Crossfade right before the track ends so Song A's
    // outro tail overlaps seamlessly right across Song B's rising intro!
    if (
      mashupCrossfade &&
      !video.paused &&
      !video.ended &&
      !adActive &&
      Number.isFinite(video.duration) &&
      Number.isFinite(video.currentTime)
    ) {
      const sleepEndOfTrack =
        state.settings.utilities.sleepTimer.active &&
        state.settings.utilities.sleepTimer.mode === 'end-of-track';
      const leadSec = computeMashupTriggerLeadSec(
        video.duration,
        fadeDurationSec
      );
      const remaining = video.duration - video.currentTime;
      const trackKey = `${state.nowPlaying.title}::${state.nowPlaying.artist}`;

      if (
        leadSec > 0 &&
        remaining <= leadSec &&
        remaining > 0.25 &&
        !sleepEndOfTrack &&
        !isRepeatOneActive() &&
        trackKey !== this.lastMashupTrackKey &&
        Date.now() - this.lastMashupTriggerAt > 6000
      ) {
        this.lastMashupTrackKey = trackKey;
        this.lastMashupTriggerAt = Date.now();

        const launched = this.launchMashupTail(fadeDurationSec, false);
        if (launched) {
          this.tailRing?.clear();
          this.lastAppliedFadeGain = 0.001;
          this.transitionGain.gain.setTargetAtTime(
            0.001,
            this.ctx.currentTime,
            0.025
          );
          if (state.settings.polish.trueShuffle) {
            window.dispatchEvent(new CustomEvent('sm-true-shuffle-next'));
          } else {
            executePlayerCommand('next');
          }
          return;
        }
      }
    }

    // Keep gain silent across track boundary so the next song starts cleanly from 0
    let targetGain: number;
    if (video.ended) {
      targetGain = 0.001;
    } else if (video.paused && video.currentTime <= 0.1) {
      targetGain = 0.001;
    } else {
      targetGain = computeTrackFadeGain({
        currentTime: video.currentTime,
        duration: video.duration,
        fadeDurationSec,
        enabled: fadeEnabled,
        isAd: adActive,
      });
    }

    if (Math.abs(targetGain - this.lastAppliedFadeGain) >= 0.004) {
      this.lastAppliedFadeGain = targetGain;
      this.transitionGain.gain.setTargetAtTime(
        targetGain,
        this.ctx.currentTime,
        0.045
      );
    }
  }

  private ensureAttached(): void {
    const video = getVideoElement();
    if (!video) return;

    if (!this.ctx) {
      const ctx = new AudioContext();
      this.ctx = ctx;

      // Smooth analyser for fluid spectrum bars / waves
      this.analyser = ctx.createAnalyser();
      this.analyser.fftSize = 2048;
      this.analyser.minDecibels = -85;
      this.analyser.maxDecibels = -12;
      this.analyser.smoothingTimeConstant = 0.82;

      // Fast-transient analyser for snappy beat detection without clipping mastered tracks
      this.beatAnalyser = ctx.createAnalyser();
      this.beatAnalyser.fftSize = 1024;
      this.beatAnalyser.minDecibels = -80;
      this.beatAnalyser.maxDecibels = -6;
      this.beatAnalyser.smoothingTimeConstant = 0.38;

      this.compressor = ctx.createDynamicsCompressor();

      // Dual-tap Hann-windowed Pitch Shifter (sits ahead of EQ so bass/reverb follow shifted pitch)
      this.pitchInput = ctx.createGain();
      this.pitchOutput = ctx.createGain();
      this.pitchDryGain = ctx.createGain();
      this.pitchWetGain = ctx.createGain();
      this.pitchDryGain.gain.value = 1;
      this.pitchWetGain.gain.value = 0;

      this.pitchDelayA = ctx.createDelay(0.25);
      this.pitchDelayB = ctx.createDelay(0.25);
      this.pitchDelayA.delayTime.value = 0;
      this.pitchDelayB.delayTime.value = 0;

      this.pitchGainA = ctx.createGain();
      this.pitchGainB = ctx.createGain();
      this.pitchGainA.gain.value = 0;
      this.pitchGainB.gain.value = 0;

      const makeModBuffer = (direction: PitchDirection) => {
        const ch = buildPitchModChannels(direction, PITCH_MOD_BUFFER_LENGTH);
        const buf = ctx.createBuffer(4, PITCH_MOD_BUFFER_LENGTH, ctx.sampleRate);
        buf.copyToChannel(ch.delayA, 0);
        buf.copyToChannel(ch.delayB, 1);
        buf.copyToChannel(ch.winA, 2);
        buf.copyToChannel(ch.winB, 3);
        return buf;
      };
      this.pitchModUpBuffer = makeModBuffer('up');
      this.pitchModDownBuffer = makeModBuffer('down');

      this.pitchModSplitter = ctx.createChannelSplitter(4);
      this.pitchModSplitter.channelInterpretation = 'discrete';
      this.pitchModSplitter.connect(this.pitchDelayA.delayTime, 0);
      this.pitchModSplitter.connect(this.pitchDelayB.delayTime, 1);
      this.pitchModSplitter.connect(this.pitchGainA.gain, 2);
      this.pitchModSplitter.connect(this.pitchGainB.gain, 3);

      this.pitchInput.connect(this.pitchDryGain);
      this.pitchDryGain.connect(this.pitchOutput);

      this.pitchInput.connect(this.pitchDelayA);
      this.pitchInput.connect(this.pitchDelayB);
      this.pitchDelayA.connect(this.pitchGainA);
      this.pitchDelayB.connect(this.pitchGainB);
      this.pitchGainA.connect(this.pitchWetGain);
      this.pitchGainB.connect(this.pitchWetGain);
      this.pitchWetGain.connect(this.pitchOutput);

      // 10-Band EQ chain
      this.filters = EQ_BAND_FREQUENCIES.map((freq, index) => {
        const filter = ctx.createBiquadFilter();
        filter.frequency.value = freq;
        if (index === 0) {
          filter.type = 'lowshelf';
        } else if (index === EQ_BAND_FREQUENCIES.length - 1) {
          filter.type = 'highshelf';
        } else {
          filter.type = 'peaking';
          filter.Q.value = 1.4;
        }
        return filter;
      });

      for (let i = 0; i < this.filters.length - 1; i++) {
        this.filters[i]!.connect(this.filters[i + 1]!);
      }
      this.pitchOutput.connect(this.filters[0]!);

      // Stereo Width Mid/Side Matrix
      const splitter = ctx.createChannelSplitter(2);
      const merger = ctx.createChannelMerger(2);
      this.widthLL = ctx.createGain();
      this.widthRL = ctx.createGain();
      this.widthLR = ctx.createGain();
      this.widthRR = ctx.createGain();

      this.filters[this.filters.length - 1]!.connect(splitter);
      splitter.connect(this.widthLL, 0);
      splitter.connect(this.widthRL, 1);
      splitter.connect(this.widthLR, 0);
      splitter.connect(this.widthRR, 1);

      this.widthLL.connect(merger, 0, 0);
      this.widthRL.connect(merger, 0, 0);
      this.widthLR.connect(merger, 0, 1);
      this.widthRR.connect(merger, 0, 1);

      // Reverb Wet/Dry Bus
      this.dryGain = ctx.createGain();
      this.wetGain = ctx.createGain();
      this.convolver = ctx.createConvolver();
      this.convolver.buffer = createSyntheticImpulseResponse(ctx, 2.6, 2.8);

      // Smart Loudness Normalizer -> Safety Peak Limiter
      this.normalizerGain = ctx.createGain();
      this.normalizerGain.gain.value = 1;
      merger.connect(this.dryGain);
      merger.connect(this.convolver);
      this.convolver.connect(this.wetGain);

      this.dryGain.connect(this.normalizerGain);
      this.wetGain.connect(this.normalizerGain);
      this.normalizerGain.connect(this.compressor);

      // Dedicated transition GainNode feeds both analysers and output so visualizers & audio fade smoothly together
      this.transitionGain = ctx.createGain();
      this.transitionGain.gain.value = 1;
      this.compressor.connect(this.transitionGain);
      this.transitionGain.connect(this.beatAnalyser);
      this.transitionGain.connect(this.analyser);
      this.analyser.connect(ctx.destination);

      // Lightweight parallel stereo ring buffer (~11 callbacks/sec, <0.05ms each) for live DJ Mashup tails
      this.tailRing = new StereoTailRingBuffer(ctx.sampleRate, 3.0);
      this.tailCaptureNode = ctx.createScriptProcessor(4096, 2, 2);
      this.tailSilentSink = ctx.createGain();
      this.tailSilentSink.gain.value = 0;
      this.tailCaptureNode.onaudioprocess = (ev) => {
        const { fadeEnabled, mashupCrossfade } =
          useSuperMusicStore.getState().settings.audio;
        if (!fadeEnabled || !mashupCrossfade) return;
        const vid = getVideoElement();
        if (!vid || vid.paused || vid.ended || isAdPlaying()) return;
        const inL = ev.inputBuffer.getChannelData(0);
        const inR =
          ev.inputBuffer.numberOfChannels > 1
            ? ev.inputBuffer.getChannelData(1)
            : inL;
        this.tailRing?.push(inL, inR);
      };
      this.compressor.connect(this.tailCaptureNode);
      this.tailCaptureNode.connect(this.tailSilentSink);
      this.tailSilentSink.connect(ctx.destination);

      this.syncAudioGraph();
    }

    if (video !== this.currentVideo) {
      let source = this.connectedElements.get(video);
      if (!source) {
        try {
          source = this.ctx.createMediaElementSource(video);
          this.connectedElements.set(video, source);
          const syncVideo = () => {
            this.applyPlaybackRateToVideo();
            if (this.ctx?.state === 'suspended') {
              void this.ctx.resume();
            }
            this.updateTrackFade();
          };
          const onTrackBoundary = () => {
            // Skip fade/mashup reset when switching between Song/Video streams on the same track
            const avUntil = Number(
              document.documentElement.dataset.smAvSwitchingUntil || 0
            );
            if (avUntil > Date.now()) {
              return;
            }
            const { fadeEnabled, fadeDurationSec, mashupCrossfade } =
              useSuperMusicStore.getState().settings.audio;
            if (fadeEnabled && this.ctx && this.transitionGain) {
              // On manual skip mid-song, fire a crisp echo-out mashup tail if not already crossfading
              if (
                mashupCrossfade &&
                !isAdPlaying() &&
                Date.now() - this.lastMashupTriggerAt > 2500
              ) {
                this.lastMashupTriggerAt = Date.now();
                this.launchMashupTail(fadeDurationSec, true);
              }
              this.tailRing?.clear();
              this.lastAppliedFadeGain = 0.001;
              this.transitionGain.gain.setTargetAtTime(
                0.001,
                this.ctx.currentTime,
                0.015
              );
            }
          };
          video.addEventListener('play', syncVideo);
          video.addEventListener('loadedmetadata', syncVideo);
          video.addEventListener('seeked', syncVideo);
          video.addEventListener('ended', onTrackBoundary);
          video.addEventListener('emptied', onTrackBoundary);
        } catch {
          return;
        }
      }
      try {
        source.disconnect();
      } catch {
        // Ignore if not previously connected
      }
      source.connect(this.pitchInput!);
      this.currentVideo = video;
    }

    if (this.ctx.state === 'suspended' && this.hasUserGesture) {
      void this.ctx.resume();
    }
  }
}
