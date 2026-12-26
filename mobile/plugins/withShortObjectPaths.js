const { withGradleProperties } = require('expo/config-plugins');

module.exports = (config) =>
  withGradleProperties(config, (mod) => {
    mod.modResults.push({ type: 'property', key: 'expo.android.cmakeObjectPathMax', value: '240' });
    return mod;
  });
