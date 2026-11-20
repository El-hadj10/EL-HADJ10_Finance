import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.elhadj10.finance',
  appName: 'EL-HADJ10 Finance',
  webDir: 'dist',
  plugins: {
    SystemBars: {
      insetsHandling: 'native',
      // En-tête clair : icônes de la barre d'état en foncé pour rester lisibles.
      style: 'DARK'
    }
  }
};

export default config;
