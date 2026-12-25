import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.yildizmasal.app',
  appName: 'YıldızMasal',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
  android: {
    backgroundColor: '#0B1026',
    allowMixedContent: false,
  },
  ios: {
    backgroundColor: '#0B1026',
    contentInset: 'automatic',
  },
};

export default config;
