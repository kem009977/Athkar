import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.athkar.app',
  appName: 'أذكار',
  webDir: 'dist',
  bundledWebRuntime: false,
  plugins: {
    LocalNotifications: {
      smallIcon: 'ic_stat_icon_config_sample',
      iconColor: '#16745b'
    },
    CapacitorUpdater: {
      autoUpdate: true,
      updateUrl: 'https://api.capgo.app/updates',
      statsUrl: 'https://api.capgo.app/stats'
    }
  },
  server: {
    androidScheme: 'https'
  }
};

export default config;