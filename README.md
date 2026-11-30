# Content Guard

![Content Guard](https://raw.githubusercontent.com/MohdWaseem789/strapi-plugin-content-guard/main/logo.jpg)

Small Strapi 5 plugin for Community Edition. I built it because CE does not give you review workflows or expiry tooling out of the box, but real projects still need publish checks and content that does not go stale.

**npm:** `strapi-plugin-content-guard` · **License:** MIT · **Strapi:** 5.0 and up (5.x only, not v4)

Install **1.0.3 or newer** if you pull from npm. The first release (1.0.0) could blank the admin on some setups; later versions ship a built admin bundle.

---

## What it does

- Stops publish when required fields are missing (`block` rules)
- Warns on optional fields without blocking (`warn` rules)
- Adds `expiresAt` and `reviewBy` on draft & publish types
- Shows a health screen: expired, expiring soon, review due (with links to edit entries)
- Optional daily cron scan, auto-unpublish, and email digest
- Content Manager side panel for the entry you have open

Settings live under **Settings → Content Guard**. The plugin does not phone home or collect analytics.

---

## Install

```bash
npm install strapi-plugin-content-guard
```

```js
// config/plugins.ts
export default {
  'content-guard': {
    enabled: true,
    config: {},
  },
};
```

Turn on cron if you want scheduled scans:

```js
// config/server.ts
export default {
  cron: { enabled: true },
};
```

Then rebuild and run the admin:

```bash
npm run build
# or
npm run develop
```

You should see **Content Guard** in the left menu.

---

## Config

Defaults go in `config/plugins.ts`. Anything you change in the settings UI is saved in the plugin store and overrides those defaults at runtime.

```js
'content-guard': {
  enabled: true,
  config: {
    contentTypes: [], // leave empty = all api::* with draft & publish
    fields: {
      expiresAt: 'expiresAt',
      reviewBy: 'reviewBy',
    },
    publishRules: {
      'api::page.page': {
        block: ['title', 'slug'],
        warn: ['seo.metaTitle', 'seo.metaDescription'],
      },
    },
    reviewWarningDays: 7,
    expiryWarningDays: 7,
    autoUnpublish: false,
    cron: '0 0 * * *',
    digest: {
      enabled: false,
      emails: ['editor@example.com'],
      onlyWhenIssues: true,
      includeManualScans: false,
    },
  },
},
```

You can still use the old shape `['title', 'slug']` per content-type — those count as hard blocks only.

Digests need a normal Strapi Email setup (SMTP or whatever provider you already use).

---

## Strapi versions

Tested on **5.4.x** and newer 5.x releases. It should work on any **5.0+** app that uses the standard React 18 admin and Design System v2.

After `npm install`, run `npm run build` or `npm run develop` once so the admin picks up the plugin.

---

## White admin screen after install

If the whole admin is white and the console mentions `flushSync` or `react-dom`, upgrade the package and clear Vite’s cache:

```bash
npm install strapi-plugin-content-guard@latest
```

```powershell
Remove-Item -Recurse -Force node_modules\.vite
npm run develop
```

If it still happens, add `src/admin/vite.config.ts`:

```ts
import { mergeConfig, type UserConfig } from 'vite';

export default (config: UserConfig) =>
  mergeConfig(config, {
    optimizeDeps: { include: ['react-dom', 'react-dom/client'] },
  });
```

---

## Security notes

All plugin routes are **admin-only** (`admin::isAuthenticatedAdmin`). There is no public REST surface for this plugin.

Settings are validated on the server (emails, numbers, publish rule keys). Runtime config is stored in your Strapi database via the plugin store. The plugin never asks for or stores Strapi API tokens or admin passwords.

---

## Development

Clone [the repo](https://github.com/MohdWaseem789/strapi-plugin-content-guard), or wire it locally:

```js
'content-guard': {
  enabled: true,
  resolve: './src/plugins/content-guard',
  config: {},
},
```

Before publishing to npm:

```bash
npm run build
npm run verify
```

---

## Issues

https://github.com/MohdWaseem789/strapi-plugin-content-guard/issues

## License

MIT — see [LICENSE](./LICENSE).