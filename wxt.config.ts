import { defineConfig } from 'wxt';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  srcDir: 'src',
  modules: ['@wxt-dev/module-react'],
  vite: () => ({
    plugins: [tailwindcss()],
  }),
  manifest: {
    name: 'SuperMusic — Premium YouTube Music',
    short_name: 'SuperMusic',
    description:
      'Transform YouTube Music into a premium audio platform with a Spotify-grade maximized lyrics stage, beat-reactive backgrounds, Document PiP mini-player, 10-band EQ & audio vibes, OKLCH themes, and 60fps visualizers.',
    version: '2.2.0',
    permissions: [
      'storage',
      'notifications',
      'sidePanel',
      'tabs',
      'scripting',
      'declarativeNetRequest',
    ],
    declarative_net_request: {
      rule_resources: [
        {
          id: 'adblock_rules',
          enabled: true,
          path: 'rules/adblock.json',
        },
      ],
    },
    host_permissions: [
      'https://music.youtube.com/*',
      'https://*.googleusercontent.com/*',
      'https://i.ytimg.com/*',
      'https://lrclib.net/*',
      'http://*/*',
      'https://*/*',
      'file:///*',
    ],
    icons: {
      16: 'icon/16.png',
      32: 'icon/32.png',
      48: 'icon/48.png',
      128: 'icon/128.png',
    },
    action: {
      default_title: 'SuperMusic',
    },
    web_accessible_resources: [
      {
        resources: ['fonts/*.woff2', 'icon/*.png'],
        matches: [
          'https://music.youtube.com/*',
          'https://*/*',
          'http://*/*',
          'file:///*',
        ],
      },
    ],
  },
});
