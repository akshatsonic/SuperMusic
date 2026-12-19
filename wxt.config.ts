import { defineConfig } from 'wxt';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  srcDir: 'src',
  modules: ['@wxt-dev/module-react'],
  vite: () => ({
    plugins: [tailwindcss()],
  }),
  manifest: ({ browser }) => ({
    name: '__MSG_extName__',
    short_name: 'SuperMusic',
    description: '__MSG_extDesc__',
    default_locale: 'en',
    version: '2.3.0',
    ...(browser !== 'firefox' ? { minimum_chrome_version: '114' } : {}),
    ...(browser === 'firefox'
      ? {
          browser_specific_settings: {
            gecko: {
              id: 'supermusic@aboodmadi.dev',
              strict_min_version: '128.0',
              data_collection_permissions: {
                required: ['none'],
              },
            },
          },
        }
      : {}),
    permissions: [
      'storage',
      'notifications',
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
      'https://ws.audioscrobbler.com/*',
      'http://*/*',
      'https://*/*',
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
        matches: ['https://music.youtube.com/*', 'https://*/*', 'http://*/*'],
      },
    ],
  }),
});
