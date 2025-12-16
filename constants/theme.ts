/**
 * Agave Community App Theme
 * Green-based color palette inspired by agave plants
 */

import { Platform } from "react-native";

// Primary accent colors
const accentLight = "#2D5A27"; // Deep green
const accentDark = "#4A7C43"; // Lighter green for dark mode

export const Colors = {
  light: {
    text: "#1A1A1A",
    textSecondary: "#666666",
    textDisabled: "#AAAAAA",
    background: "#F5F5F0", // Off-white with natural tone
    card: "#FFFFFF",
    elevated: "#FAFAFA",
    tint: accentLight,
    icon: "#687076",
    tabIconDefault: "#687076",
    tabIconSelected: accentLight,
    border: "#E5E5E5",
    success: "#34C759",
    error: "#FF3B30",
    like: "#FF3B30",
  },
  dark: {
    text: "#ECEDEE",
    textSecondary: "#9BA1A6",
    textDisabled: "#666666",
    background: "#121212",
    card: "#1E1E1E",
    elevated: "#2A2A2A",
    tint: accentDark,
    icon: "#9BA1A6",
    tabIconDefault: "#9BA1A6",
    tabIconSelected: accentDark,
    border: "#333333",
    success: "#30D158",
    error: "#FF453A",
    like: "#FF453A",
  },
};

export const Fonts = Platform.select({
  ios: {
    sans: "system-ui",
    serif: "ui-serif",
    rounded: "ui-rounded",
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

// Spacing based on 8pt grid
export const Spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
};

// Border radius
export const Radius = {
  button: 12,
  card: 16,
  sheet: 24,
  avatar: 9999, // Full circle
};
