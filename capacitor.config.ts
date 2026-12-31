import type { CapacitorConfig } from "@capacitor/cli";
const config: CapacitorConfig = {
  appId: "io.github.mikeyjane112.visionboard",
  appName: "Vision Board",
  webDir: "out",
  backgroundColor: "#fbf3e2",
  android: { allowMixedContent: false },
  plugins: {
    SplashScreen: { launchShowDuration: 900, backgroundColor: "#fbf3e2", showSpinner: false, androidSplashResourceName: "splash", androidScaleType: "CENTER_CROP" },
    StatusBar: { style: "LIGHT", backgroundColor: "#fbf3e2" },
  },
};
export default config;
