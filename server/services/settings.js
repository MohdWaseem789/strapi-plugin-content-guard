'use strict';

const STORE_KEY = 'settings';

const RUNTIME_KEYS = [
  'autoUnpublish',
  'reviewWarningDays',
  'expiryWarningDays',
  'publishRules',
  'digest',
];

module.exports = ({ strapi }) => ({
  store() {
    return strapi.store({
      type: 'plugin',
      name: 'content-guard',
    });
  },

  fileConfig() {
    return strapi.config.get('plugin::content-guard') || {};
  },

  async getOverrides() {
    const stored = await this.store().get({ key: STORE_KEY });
    return stored && typeof stored === 'object' ? stored : {};
  },

  /**
   * Merged effective config: file defaults + admin UI overrides.
   * Schema-related keys (contentTypes, fields, cron) stay file-only.
   */
  async getEffective() {
    const base = this.fileConfig();
    const overrides = await this.getOverrides();

    const digest = {
      enabled: false,
      emails: [],
      onlyWhenIssues: true,
      includeManualScans: false,
      ...(base.digest || {}),
      ...(overrides.digest || {}),
    };

    if (typeof digest.emails === 'string') {
      digest.emails = digest.emails
        .split(/[,;\s]+/)
        .map((e) => e.trim())
        .filter(Boolean);
    }

    return {
      ...base,
      autoUnpublish:
        overrides.autoUnpublish !== undefined
          ? Boolean(overrides.autoUnpublish)
          : Boolean(base.autoUnpublish),
      reviewWarningDays:
        overrides.reviewWarningDays !== undefined
          ? Number(overrides.reviewWarningDays)
          : (base.reviewWarningDays ?? 7),
      expiryWarningDays:
        overrides.expiryWarningDays !== undefined
          ? Number(overrides.expiryWarningDays)
          : (base.expiryWarningDays ?? 7),
      publishRules: {
        ...(base.publishRules || {}),
        ...(overrides.publishRules || {}),
      },
      digest,
      _source: {
        file: true,
        store: Object.keys(overrides).length > 0,
      },
    };
  },

  async getPublicSettings() {
    const effective = await this.getEffective();
    const overrides = await this.getOverrides();

    return {
      autoUnpublish: effective.autoUnpublish,
      reviewWarningDays: effective.reviewWarningDays,
      expiryWarningDays: effective.expiryWarningDays,
      publishRules: effective.publishRules,
      digest: {
        enabled: effective.digest.enabled,
        emails: effective.digest.emails,
        onlyWhenIssues: effective.digest.onlyWhenIssues,
        includeManualScans: effective.digest.includeManualScans,
      },
      contentTypes: effective.contentTypes || [],
      fields: effective.fields,
      cron: effective.cron,
      trackedContentTypes: strapi
        .plugin('content-guard')
        .service('health')
        .resolveTargetUids(effective),
      overrides,
    };
  },

  sanitizePayload(body = {}) {
    const next = {};

    if (body.autoUnpublish !== undefined) {
      next.autoUnpublish = Boolean(body.autoUnpublish);
    }

    if (body.reviewWarningDays !== undefined) {
      const n = Number(body.reviewWarningDays);
      if (!Number.isFinite(n) || n < 0 || n > 365) {
        throw Object.assign(new Error('reviewWarningDays must be between 0 and 365'), {
          status: 400,
        });
      }
      next.reviewWarningDays = Math.floor(n);
    }

    if (body.expiryWarningDays !== undefined) {
      const n = Number(body.expiryWarningDays);
      if (!Number.isFinite(n) || n < 0 || n > 365) {
        throw Object.assign(new Error('expiryWarningDays must be between 0 and 365'), {
          status: 400,
        });
      }
      next.expiryWarningDays = Math.floor(n);
    }

    if (body.publishRules !== undefined) {
      if (typeof body.publishRules !== 'object' || Array.isArray(body.publishRules)) {
        throw Object.assign(new Error('publishRules must be an object keyed by UID'), {
          status: 400,
        });
      }
      next.publishRules = body.publishRules;
    }

    if (body.digest !== undefined) {
      if (typeof body.digest !== 'object' || Array.isArray(body.digest)) {
        throw Object.assign(new Error('digest must be an object'), { status: 400 });
      }

      let emails = body.digest.emails ?? [];
      if (typeof emails === 'string') {
        emails = emails
          .split(/[,;\s]+/)
          .map((e) => e.trim())
          .filter(Boolean);
      }
      if (!Array.isArray(emails)) {
        throw Object.assign(new Error('digest.emails must be an array or comma-separated string'), {
          status: 400,
        });
      }

      const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      for (const email of emails) {
        if (!emailPattern.test(email)) {
          throw Object.assign(new Error(`Invalid digest email: ${email}`), { status: 400 });
        }
      }

      next.digest = {
        enabled: Boolean(body.digest.enabled),
        emails,
        onlyWhenIssues:
          body.digest.onlyWhenIssues === undefined
            ? true
            : Boolean(body.digest.onlyWhenIssues),
        includeManualScans: Boolean(body.digest.includeManualScans),
      };
    }

    // Reject unknown keys that could confuse schema injection
    for (const key of Object.keys(body)) {
      if (!RUNTIME_KEYS.includes(key)) {
        // ignore read-only / unknown keys silently for UX (settings form may echo them)
      }
    }

    return next;
  },

  async update(body) {
    const patch = this.sanitizePayload(body);
    const current = await this.getOverrides();
    const merged = {
      ...current,
      ...patch,
      digest: patch.digest
        ? { ...(current.digest || {}), ...patch.digest }
        : current.digest,
      publishRules: patch.publishRules
        ? { ...(current.publishRules || {}), ...patch.publishRules }
        : current.publishRules,
    };

    await this.store().set({ key: STORE_KEY, value: merged });
    return this.getPublicSettings();
  },
});
