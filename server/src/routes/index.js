'use strict';

const adminAuth = {
  policies: ['admin::isAuthenticatedAdmin'],
};

module.exports = {
  admin: {
    type: 'admin',
    routes: [
      {
        method: 'GET',
        path: '/health',
        handler: 'health.overview',
        config: adminAuth,
      },
      {
        method: 'POST',
        path: '/scan',
        handler: 'health.scan',
        config: adminAuth,
      },
      {
        method: 'GET',
        path: '/validate',
        handler: 'health.validate',
        config: adminAuth,
      },
      {
        method: 'GET',
        path: '/settings',
        handler: 'settings.get',
        config: adminAuth,
      },
      {
        method: 'PUT',
        path: '/settings',
        handler: 'settings.update',
        config: adminAuth,
      },
    ],
  },
};
