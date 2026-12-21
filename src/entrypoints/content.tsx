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
import { SettingsPageController } from '../content/settings/SettingsPageController';
import { StatsPageController } from '../content/stats/StatsPageController';
import { StatsTracker } from '../content/stats/StatsTracker';
import { PageBeatReactor } from '../content/theme/PageBeatReactor';
import { ThemeManager } from '../content/theme/ThemeManager';
import { injectDocumentFonts } from '../lib/fonts/fontLoader';
import {
  type LifecycleModule,
  safeCall,
  safeDestroyModules,
  safeStartModules,
} from '../shared/safeRun';
import { initStoreSync, useSuperMusicStore } from '../shared/store';
import type { RuntimeMessage } from '../shared/types';

export default defineContentScript({
  matches: ['https://music.youtube.com/*'],
  runAt: 'document_idle',
  cssInjectionMode: 'ui',

  async main(ctx) {
    safeCall('Fonts', 'inject', () => injectDocumentFonts());
    const unsubStore = initStoreSync();

    const audioEngine = new AudioEngine();
    const modules: ReadonlyArray<readonly [string, LifecycleModule]> = [
      ['ThemeManager', new ThemeManager()],
      ['MediaSync', new MediaSync()],
      ['AudioEngine', audioEngine],
      ['VisualizerCanvas', new VisualizerCanvas(audioEngine)],
      ['SleepTimer', new SleepTimerController()],
      ['LyricsService', new LyricsService()],
      ['StatsTracker', new StatsTracker()],
      ['StatsPage', new StatsPageController()],
      ['SettingsPage', new SettingsPageController(audioEngine)],
      ['NativeEmbeds', new YtmNativeEmbeds()],
      ['PageBeatReactor', new PageBeatReactor(audioEngine)],
      ['VideoAmbienceSync', new VideoAmbienceSync()],
      ['AdBlocker', new AdBlocker()],
      ['CinemaStudio', new CinemaStudioController()],
      ['PlaylistEnhancer', new PlaylistEnhancer()],
      ['PlaylistFolders', new PlaylistFoldersController()],
      ['TrueShuffle', new TrueShuffleController()],
    ];

    safeStartModules(modules);

    const onRuntimeMessage = (message: RuntimeMessage) => {
      if (!message || typeof message !== 'object') return;
      safeCall('RuntimeMessage', message.type, () => {
        if (message.type === 'PLAYER_COMMAND') {
          executePlayerCommand(message.command, message.value);
        } else if (message.type === 'OPEN_STAGE') {
          useSuperMusicStore.getState().setStageOpen(true);
        } else if (message.type === 'OPEN_SETTINGS_PAGE') {
          useSuperMusicStore.getState().setSettingsPageOpen(true);
        } else if (message.type === 'OPEN_STATS_PAGE') {
          useSuperMusicStore.getState().setStatsPageOpen(true);
        } else if (message.type === 'START_TOUR') {
          useSuperMusicStore.getState().setTourOpen(true, 0);
        }
      });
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
      safeDestroyModules(modules);
      unsubStore();
    });
  },
});
