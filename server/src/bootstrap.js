'use strict';

module.exports = async ({ strapi }) => {
  const pluginConfig = strapi.config.get('plugin::content-guard') || {};
  const cronRule = pluginConfig.cron || '0 0 * * *';

  strapi.cron.add({
    contentGuardDailyScan: {
      task: async ({ strapi: app }) => {
        const service = app.plugin('content-guard').service('health');
        const result = await service.scanAndAct({ source: 'cron' });
        app.log.info(
          `[content-guard] scan complete — expired: ${result.expired}, dueSoon: ${result.dueSoon}, reviewDue: ${result.reviewDue}, unpublished: ${result.unpublished}, digest: ${result.digest?.sent ? 'sent' : result.digest?.reason || 'n/a'}`
        );
      },
      options: {
        rule: cronRule,
      },
    },
  });

  strapi.log.info('[content-guard] plugin bootstrapped (cron registered)');
};
