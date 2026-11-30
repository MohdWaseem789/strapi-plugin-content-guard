'use strict';

module.exports = ({ strapi }) => ({
  async getConfig() {
    return strapi.plugin('content-guard').service('settings').getEffective();
  },

  resolveTargetUids(pluginConfig) {
    const configured = pluginConfig?.contentTypes || [];

    if (configured.length > 0) {
      return configured.filter((uid) => Boolean(strapi.contentTypes[uid]));
    }

    return Object.keys(strapi.contentTypes).filter((uid) => {
      const ct = strapi.contentTypes[uid];
      return uid.startsWith('api::') && ct?.options?.draftAndPublish === true;
    });
  },

  addDays(date, days) {
    const d = new Date(date);
    d.setDate(d.getDate() + days);
    return d;
  },

  async collectEntries() {
    const pluginConfig = await this.getConfig();
    const fieldNames = pluginConfig.fields || {
      expiresAt: 'expiresAt',
      reviewBy: 'reviewBy',
    };
    const expiryWarningDays = pluginConfig.expiryWarningDays ?? 7;
    const reviewWarningDays = pluginConfig.reviewWarningDays ?? 7;

    const now = new Date();
    const expiryWarnUntil = this.addDays(now, expiryWarningDays);
    const reviewWarnUntil = this.addDays(now, reviewWarningDays);

    const expired = [];
    const dueSoon = [];
    const reviewDue = [];

    for (const uid of this.resolveTargetUids(pluginConfig)) {
      const contentType = strapi.contentTypes[uid];
      const displayName = contentType?.info?.displayName || uid;
      const kind = contentType?.kind || 'collectionType';

      let entries = [];
      try {
        entries = await strapi.documents(uid).findMany({
          status: 'published',
          limit: 1000,
        });
      } catch (error) {
        strapi.log.warn(`[content-guard] skip ${uid}: ${error.message}`);
        continue;
      }

      for (const entry of entries) {
        const base = {
          uid,
          kind,
          displayName,
          documentId: entry.documentId,
          id: entry.id,
          title:
            entry.title ||
            entry.name ||
            entry.question ||
            entry.slug ||
            entry.documentId,
          expiresAt: entry[fieldNames.expiresAt] || null,
          reviewBy: entry[fieldNames.reviewBy] || null,
          publishedAt: entry.publishedAt || null,
          editPath: buildEditPath(uid, entry.documentId, kind),
        };

        if (base.expiresAt) {
          const expires = new Date(base.expiresAt);
          if (expires <= now) {
            expired.push(base);
          } else if (expires <= expiryWarnUntil) {
            dueSoon.push(base);
          }
        }

        if (base.reviewBy) {
          const reviewDate = new Date(base.reviewBy);
          if (reviewDate <= reviewWarnUntil) {
            reviewDue.push(base);
          }
        }
      }
    }

    const sortByDate = (key) => (a, b) => {
      const av = a[key] ? new Date(a[key]).getTime() : Number.MAX_SAFE_INTEGER;
      const bv = b[key] ? new Date(b[key]).getTime() : Number.MAX_SAFE_INTEGER;
      return av - bv;
    };

    expired.sort(sortByDate('expiresAt'));
    dueSoon.sort(sortByDate('expiresAt'));
    reviewDue.sort(sortByDate('reviewBy'));

    return {
      generatedAt: now.toISOString(),
      counts: {
        expired: expired.length,
        dueSoon: dueSoon.length,
        reviewDue: reviewDue.length,
      },
      expired,
      dueSoon,
      reviewDue,
      config: {
        autoUnpublish: Boolean(pluginConfig.autoUnpublish),
        expiryWarningDays,
        reviewWarningDays,
        fields: fieldNames,
        contentTypes: this.resolveTargetUids(pluginConfig),
        publishRules: pluginConfig.publishRules || {},
        digest: {
          enabled: Boolean(pluginConfig.digest?.enabled),
          recipientCount: Array.isArray(pluginConfig.digest?.emails)
            ? pluginConfig.digest.emails.length
            : 0,
        },
      },
    };
  },

  async scanAndAct({ source = 'cron' } = {}) {
    const report = await this.collectEntries();
    const pluginConfig = await this.getConfig();
    let unpublished = 0;

    if (pluginConfig.autoUnpublish) {
      for (const item of report.expired) {
        try {
          await strapi.documents(item.uid).unpublish({
            documentId: item.documentId,
          });
          unpublished += 1;
          strapi.log.info(
            `[content-guard] auto-unpublished ${item.uid} ${item.documentId}`
          );
        } catch (error) {
          strapi.log.error(
            `[content-guard] failed to unpublish ${item.uid} ${item.documentId}: ${error.message}`
          );
        }
      }
    }

    const digest = await strapi
      .plugin('content-guard')
      .service('digest')
      .sendHealthDigest(report, { source, unpublished });

    return {
      expired: report.counts.expired,
      dueSoon: report.counts.dueSoon,
      reviewDue: report.counts.reviewDue,
      unpublished,
      digest,
    };
  },
});

function buildEditPath(uid, documentId, kind) {
  if (kind === 'singleType') {
    return `/content-manager/single-types/${uid}`;
  }
  return `/content-manager/collection-types/${uid}/${documentId}`;
}
