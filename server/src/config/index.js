'use strict';

module.exports = {
  default: {
    /**
     * Content-types managed by Content Guard.
     * Example: ['api::announcement.announcement', 'api::page.page']
     * Empty = all api::* collection/single types with draftAndPublish.
     */
    contentTypes: [],

    /** Field names injected/used for governance */
    fields: {
      expiresAt: 'expiresAt',
      reviewBy: 'reviewBy',
    },

    /**
     * Publish rules per content-type.
     * Legacy: string[] → all treated as hard blocks.
     * Preferred:
     * {
     *   'api::page.page': {
     *     block: ['title', 'slug'],
     *     warn: ['seo.metaTitle', 'seo.metaDescription'],
     *   }
     * }
     */
    publishRules: {},

    /** Warn / list entries this many days before reviewBy */
    reviewWarningDays: 7,

    /** Warn / list entries this many days before expiresAt */
    expiryWarningDays: 7,

    /** Automatically unpublish when expiresAt is past */
    autoUnpublish: false,

    /** Cron expression for health scan (needs config/server.ts cron.enabled = true) */
    cron: '0 0 * * *',

    /**
     * Email digest after scheduled (and optionally manual) scans.
     * Uses Strapi Email plugin — configure a provider in config/plugins.ts.
     */
    digest: {
      enabled: false,
      emails: [],
      onlyWhenIssues: true,
      includeManualScans: false,
    },
  },
  validator() {},
};
