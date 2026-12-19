import '../content/overlay/overlay.css';
import '../content/stage/stage.css';
import { createRoot } from 'react-dom/client';
import { AudioEngine } from '../content/audio/AudioEngine';
import { VisualizerCanvas } from '../content/audio/VisualizerCanvas';
import { CinemaStudioController } from '../content/cinema/CinemaStudioController';
import { AdBlocker } from '../content/dom/AdBlocker';
import { MediaSync } from '../content/dom/MediaSync';
import { PlaylistEnhancer } from '../content/dom/PlaylistEnhancer';
import { PlaylistFoldersController } from '../content/dom/PlaylistFoldersController';
import { SleepTimerController } from '../content/dom/SleepTimerController';
import { TrueShuffleController } from '../content/dom/TrueShuffleController';
import { VideoAmbienceSync } from '../content/dom/VideoAmbienceSync';
import { YtmNativeEmbeds } from '../content/dom/YtmNativeEmbeds';
import { executePlayerCommand } from '../content/dom/ytmSelectors';
import { LyricsService } from '../content/lyrics/LyricsService';
import { AudioEngineContext } from '../content/overlay/AudioEngineContext';
import { OverlayApp } from '../content/overlay/OverlayApp';
import { LastFmScrobbler } from '../content/stats/LastFmScrobbler';
import { StatsTracker } from '../content/stats/StatsTracker';
import { PageBeatReactor } from '../content/theme/PageBeatReactor';
import { ThemeManager } from '../content/theme/ThemeManager';
import { injectDocumentFonts } from '../lib/fonts/fontLoader';
import { initStoreSync, useSuperMusicStore } from '../shared/store';
import type { RuntimeMessage } from '../shared/types';

export default defineContentScript({
  matches: ['https://music.youtube.com/*'],
  runAt: 'document_idle',
  cssInjectionMode: 'ui',

  async main(ctx) {
    injectDocumentFonts();
    const unsubStore = initStoreSync();

    const themeManager = new ThemeManager();
    const mediaSync = new MediaSync();
    const audioEngine = new AudioEngine();
    const visualizerCanvas = new VisualizerCanvas(audioEngine);
    const sleepTimer = new SleepTimerController();
    const lyricsService = new LyricsService();
    const statsTracker = new StatsTracker();
    const nativeEmbeds = new YtmNativeEmbeds();
    const pageBeatReactor = new PageBeatReactor(audioEngine);
    const videoAmbienceSync = new VideoAmbienceSync();
    const adBlocker = new AdBlocker();
    const cinemaStudio = new CinemaStudioController();
    const playlistEnhancer = new PlaylistEnhancer();
    const playlistFolders = new PlaylistFoldersController();
    const trueShuffle = new TrueShuffleController();
    const lastFmScrobbler = new LastFmScrobbler();

    themeManager.start();
    mediaSync.start();
    audioEngine.start();
    visualizerCanvas.start();
    sleepTimer.start();
    lyricsService.start();
    statsTracker.start();
    nativeEmbeds.start();
    pageBeatReactor.start();
    videoAmbienceSync.start();
    adBlocker.start();
    cinemaStudio.start();
    playlistEnhancer.start();
    playlistFolders.start();
    trueShuffle.start();
    lastFmScrobbler.start();

    const onRuntimeMessage = (message: RuntimeMessage) => {
      if (!message || typeof message !== 'object') return;
      if (message.type === 'PLAYER_COMMAND') {
        executePlayerCommand(message.command, message.value);
      } else if (message.type === 'OPEN_STAGE') {
        useSuperMusicStore.getState().setStageOpen(true);
      } else if (message.type === 'START_TOUR') {
        useSuperMusicStore.getState().setTourOpen(true, 0);
      }
    };
    chrome.runtime.onMessage.addListener(onRuntimeMessage);

    const ui = await createShadowRootUi(ctx, {
      name: 'supermusic-overlay',
      position: 'overlay',
      anchor: 'body',
      onMount(container) {
        const mountEl = document.createElement('div');
        container.append(mountEl);
        const root = createRoot(mountEl);
        root.render(
          <AudioEngineContext.Provider value={audioEngine}>
            <OverlayApp />
          </AudioEngineContext.Provider>
        );
        return root;
      },
      onRemove(root) {
        root?.unmount();
      },
    });

    ui.mount();

    ctx.onInvalidated(() => {
      chrome.runtime.onMessage.removeListener(onRuntimeMessage);
      lastFmScrobbler.destroy();
      trueShuffle.destroy();
      playlistFolders.destroy();
      playlistEnhancer.destroy();
      cinemaStudio.destroy();
      adBlocker.destroy();
      videoAmbienceSync.destroy();
      pageBeatReactor.destroy();
      nativeEmbeds.destroy();
      statsTracker.destroy();
      lyricsService.destroy();
      sleepTimer.destroy();
      visualizerCanvas.destroy();
      audioEngine.destroy();
      mediaSync.destroy();
      themeManager.destroy();
      unsubStore();
    });
  },
});
