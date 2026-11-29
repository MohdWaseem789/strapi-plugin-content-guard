import pluginId from './pluginId';
import PluginIcon from './components/PluginIcon.jsx';
import HomePage from './pages/HomePage.jsx';
import SettingsPage from './pages/SettingsPage.jsx';
import PublishChecksPanel from './components/PublishChecksPanel.jsx';

export default {
  register(app) {
    app.addMenuLink({
      to: `plugins/${pluginId}`,
      icon: PluginIcon,
      intlLabel: {
        id: `${pluginId}.plugin.name`,
        defaultMessage: 'Content Guard',
      },
      Component: async () => ({ default: HomePage }),
      permissions: [],
    });

    app.createSettingSection(
      {
        id: pluginId,
        intlLabel: {
          id: `${pluginId}.settings.section`,
          defaultMessage: 'Content Guard',
        },
      },
      [
        {
          intlLabel: {
            id: `${pluginId}.settings.link`,
            defaultMessage: 'Configuration',
          },
          id: 'settings',
          to: `${pluginId}`,
          Component: async () => ({ default: SettingsPage }),
          permissions: [],
        },
      ]
    );

    app.registerPlugin({
      id: pluginId,
      name: 'Content Guard',
    });
  },

  bootstrap(app) {
    const contentManager = app.getPlugin('content-manager');
    if (contentManager?.apis?.addEditViewSidePanel) {
      contentManager.apis.addEditViewSidePanel([PublishChecksPanel]);
    }
  },

  async registerTrads({ locales }) {
    return locales.map((locale) => ({
      data: {},
      locale,
    }));
  },
};
