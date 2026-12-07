import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  // Must be unique on the App Store and match the bundle ID you register in
  // your Apple Developer account. Change it before the first release.
  appId: "com.phofinder.app",
  appName: "PhoFinder",
  // Where `vite build` puts the client.
  webDir: "dist/public",
  plugins: {
    PushNotifications: {
      // Show notifications as banners even while the app is open.
      presentationOptions: ["badge", "sound", "alert"],
    },
  },
};

export default config;
