/**
 * Below are the colors that are used in the app. The colors are defined in the light and dark mode.
 * There are many other ways to style your app. For example, [Nativewind](https://www.nativewind.dev/), [Tamagui](https://tamagui.dev/), [unistyles](https://reactnativeunistyles.vercel.app), etc.
 */

import { Platform } from "react-native";

export const AppColors = {
  primary: "#16A34A",
  darkGreen: "#166534",
  oliveGreen: "#65A30D",
  mintGreen: "#DCFCE7",
  softGreen: "#86EFAC",
  forestGreen: "#14532D",
  surfaceGreen: "#F0FDF4",
  mutedGray: "#D9D9D9B2",
};

export const Colors = {
  light: {
    text: "#11181C",
    background: "#fff",
    tint: AppColors.primary,
    icon: "#687076",
    tabIconDefault: "#687076",
    tabIconSelected: AppColors.primary,
    ...AppColors,
  },
  dark: {
    text: "#ECEDEE",
    background: "#151718",
    tint: AppColors.primary,
    icon: "#9BA1A6",
    tabIconDefault: "#9BA1A6",
    tabIconSelected: AppColors.primary,
    ...AppColors,
  },
};

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: "system-ui",
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: "ui-serif",
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: "ui-rounded",
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: "ui-monospace",
  },
  default: {
    sans: "normal",
    serif: "serif",
    rounded: "normal",
    mono: "monospace",
  },
  web: {
    sans: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
    serif: "Georgia, 'Times New Roman', serif",
    rounded:
      "'SF Pro Rounded', 'Hiragino Maru Gothic ProN', Meiryo, 'MS PGothic', sans-serif",
    mono: "SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace",
  },
});
