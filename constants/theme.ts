/**
 * Green Jemu Garden - Japanese Modern & Eye-Friendly Colors
 * Primary: Muted sage green (和モダンな深緑)
 * Accent: Warm beige (温かみのあるベージュ)
 * Philosophy: Sophisticated, calming, and easy on the eyes
 */

import { Platform } from "react-native";

// Primary colors
const tintColorLight = "#5a7a6f"; // Muted sage green
const tintColorDark = "#8fa89d"; // Lighter sage for dark mode

export const Colors = {
  light: {
    text: "#2d3d38", // Deep charcoal (目に優しい濃いグレー)
    background: "#f5f3f0", // Warm off-white (温かみのあるオフホワイト)
    tint: tintColorLight, // Muted sage green
    icon: "#7a8d85", // Muted green-gray
    tabIconDefault: "#a8b8b0", // Light muted green
    tabIconSelected: tintColorLight, // Sage green
    card: "#fefdfb", // Cream white
    elevated: "#f0ede8", // Light beige
    textSecondary: "#6b7a75", // Medium gray-green
    textDisabled: "#b8c4bf", // Light muted green
    border: "#d4c4bb", // Light border
    error: "#c85a54", // Muted red
    like: "#d4a574", // Warm gold
  },
  dark: {
    text: "#e8e6e2", // Light cream (目に優しい薄い色)
    background: "#1a1f1d", // Deep charcoal
    tint: tintColorDark, // Lighter sage
    icon: "#7a8d85", // Muted green-gray
    tabIconDefault: "#5a6b65", // Dark muted green
    tabIconSelected: tintColorDark, // Light sage
    card: "#242a27", // Dark gray
    elevated: "#2d3530", // Slightly lighter dark gray
    textSecondary: "#a8b8b0", // Light muted green
    textDisabled: "#5a6b65", // Dark muted green
    border: "#3d4540", // Dark border
    error: "#d4a574", // Warm gold (for error in dark mode)
    like: "#d4a574", // Warm gold
  },
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
};

export const Radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  card: 12,
  button: 8,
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
    rounded: "'SF Pro Rounded', 'Hiragino Maru Gothic ProN', Meiryo, 'MS PGothic', sans-serif",
    mono: "SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace",
  },
});
