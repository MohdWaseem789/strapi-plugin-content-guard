'use strict';

const {
  normalizeRules,
  deepPopulateFromPaths,
  evaluateDocument,
} = require('./utils/publish-rules');

/**
 * Injects expiresAt + reviewBy attributes onto configured content-types
 * and installs Document Service middleware for publish validation.
 */
module.exports = ({ strapi }) => {
  const pluginConfig = strapi.config.get('plugin::content-guard') || {};
  const fieldNames = pluginConfig.fields || {
    expiresAt: 'expiresAt',
    reviewBy: 'reviewBy',
  };

  const targetUids = resolveTargetUids(strapi, pluginConfig.contentTypes);

  for (const uid of targetUids) {
    const contentType = strapi.contentTypes[uid];
    if (!contentType?.attributes) continue;

    if (!contentType.attributes[fieldNames.expiresAt]) {
      contentType.attributes[fieldNames.expiresAt] = {
        type: 'datetime',
      };
    }

    if (!contentType.attributes[fieldNames.reviewBy]) {
      contentType.attributes[fieldNames.reviewBy] = {
        type: 'date',
      };
    }
  }

  strapi.documents.use(createPublishGuardMiddleware(strapi));
};

function resolveTargetUids(strapi, configured = []) {
  if (Array.isArray(configured) && configured.length > 0) {
    return configured.filter((uid) => Boolean(strapi.contentTypes[uid]));
  }

  return Object.keys(strapi.contentTypes).filter((uid) => {
    const ct = strapi.contentTypes[uid];
    return uid.startsWith('api::') && ct?.options?.draftAndPublish === true;
  });
}

function createPublishGuardMiddleware(strapi) {
  return async (context, next) => {
    if (context.action !== 'publish') {
      return next();
    }

    const settings = await strapi.plugin('content-guard').service('settings').getEffective();
    const rulesMap = settings.publishRules || {};
    const uid = context.uid;
    const rawRules = rulesMap[uid];
    const rules = normalizeRules(rawRules);

    if (rules.block.length === 0 && rules.warn.length === 0) {
      return next();
    }

    const documentId = context.params?.documentId;
    if (!documentId) {
      return next();
    }

    const allPaths = [...rules.block, ...rules.warn];
    const draft = await strapi.documents(uid).findOne({
      documentId,
      status: 'draft',
      populate: deepPopulateFromPaths(allPaths),
    });

    if (!draft) {
      return next();
    }

    const result = evaluateDocument(draft, rules);

    if (result.missingWarn.length > 0) {
      strapi.log.warn(
        `[content-guard] soft warnings for ${uid} ${documentId}: ${result.missingWarn.join(', ')}`
      );
    }

    if (result.missingBlock.length > 0) {
      const error = new Error(
        `Content Guard blocked publish for ${uid}: missing required fields [${result.missingBlock.join(', ')}]`
      );
      error.status = 400;
      error.name = 'ContentGuardPublishError';
      error.details = {
        uid,
        documentId,
        missing: result.missingBlock,
        warnings: result.missingWarn,
        severity: 'block',
      };
      throw error;
    }

    // Soft warnings do not block; attach for any callers that inspect context
    context.contentGuardWarnings = result.missingWarn;

    return next();
  };
}
