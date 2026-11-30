'use strict';

module.exports = ({ strapi }) => ({
  async get(ctx) {
    ctx.body = await strapi.plugin('content-guard').service('settings').getPublicSettings();
  },

  async update(ctx) {
    try {
      ctx.body = await strapi
        .plugin('content-guard')
        .service('settings')
        .update(ctx.request.body || {});
    } catch (error) {
      ctx.status = error.status || 400;
      ctx.body = {
        error: {
          message: error.message,
          name: error.name || 'BadRequest',
        },
      };
    }
  },
});
