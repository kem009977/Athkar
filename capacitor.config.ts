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
    }
  },
  server: {
    androidScheme: 'https'
  }
};

export default config;