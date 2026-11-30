'use strict';

const {
  normalizeRules,
  deepPopulateFromPaths,
  evaluateDocument,
} = require('../utils/publish-rules');

module.exports = ({ strapi }) => ({
  async overview(ctx) {
    const report = await strapi.plugin('content-guard').service('health').collectEntries();
    ctx.body = report;
  },

  async scan(ctx) {
    const result = await strapi
      .plugin('content-guard')
      .service('health')
      .scanAndAct({ source: 'manual' });
    ctx.body = { ok: true, result };
  },

  /**
   * Validate a draft against soft/hard publish rules (for CM panel + pre-publish UX).
   */
  async validate(ctx) {
    const uid = ctx.query?.uid || ctx.params?.uid;
    const documentId = ctx.query?.documentId || ctx.params?.documentId;

    if (!uid || !documentId) {
      return ctx.badRequest('uid and documentId query params are required');
    }

    if (!strapi.contentTypes[uid]) {
      return ctx.notFound(`Unknown content-type: ${uid}`);
    }

    const settings = await strapi.plugin('content-guard').service('settings').getEffective();
    const rules = normalizeRules(settings.publishRules?.[uid]);
    const allPaths = [...rules.block, ...rules.warn];

    if (allPaths.length === 0) {
      ctx.body = {
        uid,
        documentId,
        canPublish: true,
        missingBlock: [],
        missingWarn: [],
        rules,
      };
      return;
    }

    const draft = await strapi.documents(uid).findOne({
      documentId,
      status: 'draft',
      populate: deepPopulateFromPaths(allPaths),
    });

    if (!draft) {
      return ctx.notFound('Draft document not found');
    }

    const result = evaluateDocument(draft, rules);

    ctx.body = {
      uid,
      documentId,
      canPublish: result.canPublish,
      missingBlock: result.missingBlock,
      missingWarn: result.missingWarn,
      rules: result.rules,
    };
  },
});
