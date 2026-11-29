# Content Guard

![Content Guard logo](./logo.jpg)

A Strapi 5 plugin for Community Edition when you need a bit more control over what gets published and what stays live.

If you’ve used Enterprise review workflows, you already know the gap. On CE you usually end up wiring your own checks and cron jobs. This plugin packages the boring parts: publish rules, expiry / review dates, a small health screen, and an optional email digest.

**npm:** `strapi-plugin-content-guard`  
**License:** MIT  
**Author:** [Mohd Waseem](https://github.com/MohdWaseem789)

---

## What it’s for

Think announcements, pages, circulars — content that shouldn’t go out half-finished, and shouldn’t sit published forever without a second look.

You can:

- Block publish when required fields are empty
- Soft-warn on “nice to have” fields (SEO and friends) without blocking
- Track `expiresAt` and `reviewBy`
- See expired / due-soon / review-due entries in one place, with Edit links
- Turn on auto-unpublish and/or a digest email after scans

Nothing here phones home. No analytics, no secret scraping.

---

## Requirements

- Strapi 5
- Cron enabled if you want the daily scan (`config/server` → `cron.enabled: true`)
- Strapi Email plugin + a provider if you want digests

---

## Install

```bash
npm install strapi-plugin-content-guard
```

```js
// config/plugins.ts (or .js)
export default () => ({
  'content-guard': {
    enabled: true,
    config: {
      // optional — see below
    },
  },
});
```

```js
// config/server.ts
export default () => ({
  cron: { enabled: true },
});
```

Rebuild the admin (`npm run build` or `npm run develop`), then look for **Content Guard** in the menu and **Settings → Content Guard**.

### Local copy (this cms project)

```js
'content-guard': {
  enabled: true,
  resolve: './src/plugins/content-guard',
  config: { /* ... */ },
},
```

---

## Config

File config sets the defaults. Anything you change under **Settings → Content Guard** (warning windows, auto-unpublish, digest, publish rules) is stored in the plugin store and wins at runtime.

`contentTypes`, `fields`, and `cron` stay in the file — those are wired when Strapi boots.

```js
'content-guard': {
  enabled: true,
  config: {
    // leave empty to watch every api::* type with draft & publish
    contentTypes: [],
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

Old-style rules still work:

```js
publishRules: {
  'api::page.page': ['title', 'slug'], // all treated as hard blocks
}
```

---

## How it behaves

On startup the plugin adds `expiresAt` / `reviewBy` (if they’re missing) and hooks into the Document Service `publish` action.

- **block** → publish fails with a clear error  
- **warn** → publish goes through; you get a note in the Content Manager side panel  
- Dashboard lists health issues; **Edit** jumps into CM  
- Cron (or **Run scan now**) can unpublish expired entries and/or send a short digest  

---

## Accessibility

The admin screens use Strapi’s Design System v2: proper labels, live regions for status/errors, and icons plus text so color isn’t the only signal. How close you get to WCAG 2.1 AAA also depends on the admin theme itself — worth a quick keyboard + axe pass in your project.

---

## Marketplace / npm notes

When you split this into its own repo and publish:

1. Keep the MIT license and this README  
2. Use `logo.png` (~160×160) on the listing  
3. Peer-depend on `@strapi/strapi` `^5`  
4. Prefer the Strapi Plugin SDK (`build` / `verify`) before `npm publish`  
5. Submit via [Strapi Community Hub](https://community.strapi.io/submit/plugin) — they’ll run business + security review  

Guidelines: [Market Guidelines](https://community.strapi.io/help/market-guidelines)

---

## Issues

Bugs and ideas: [github.com/MohdWaseem789/strapi-plugin-content-guard/issues](https://github.com/MohdWaseem789/strapi-plugin-content-guard/issues)

## License

MIT — see [LICENSE](./LICENSE).
