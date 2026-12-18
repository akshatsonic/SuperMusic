import { createContext, useContext } from 'react';
import type { AudioEngine } from '../audio/AudioEngine';

export const AudioEngineContext = createContext<AudioEngine | null>(null);

export function useAudioEngine(): AudioEngine | null {
  return useContext(AudioEngineContext);
}
