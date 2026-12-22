import type { CapacitorConfig } from '@capacitor/cli';

/**
 * Capacitor configuration for packaging Escalera Real as a native Android APK / AAB
 * ready for Android Studio, GitHub Actions, Codemagic, and Google Play Store.
 *
 * See ANDROID_PLAYSTORE.md for step-by-step build instructions.
 */
const config: CapacitorConfig = {
  appId: 'com.escalerareal.naipes',
  appName: 'Escalera Real',
  webDir: 'dist',
  backgroundColor: '#042411',
  server: {
    androidScheme: 'https',
    cleartext: false,
  },
  android: {
    allowMixedContent: false,
    captureInput: true,
    webContentsDebuggingEnabled: false,
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 1500,
      backgroundColor: '#042411',
      showSpinner: false,
      androidScaleType: 'CENTER_INSIDE',
    },
    StatusBar: {
      backgroundColor: '#07361a',
      style: 'DARK',
    },
    FirebaseAuthentication: {
      skipNativeAuth: true,
      providers: ['google.com'],
    },
  },
};

export default config;
