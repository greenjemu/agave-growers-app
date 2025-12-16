// Fallback for using MaterialIcons on Android and web.

import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { SymbolWeight, SymbolViewProps } from "expo-symbols";
import { ComponentProps } from "react";
import { OpaqueColorValue, type StyleProp, type TextStyle } from "react-native";

type IconMapping = Record<SymbolViewProps["name"], ComponentProps<typeof MaterialIcons>["name"]>;
type IconSymbolName = keyof typeof MAPPING;

/**
 * SF Symbols to Material Icons mappings
 */
const MAPPING = {
  // Navigation
  "house.fill": "home",
  "magnifyingglass": "search",
  "message.fill": "chat-bubble",
  "person.fill": "person",
  
  // Actions
  "plus": "add",
  "plus.circle.fill": "add-circle",
  "heart.fill": "favorite",
  "heart": "favorite-border",
  "paperplane.fill": "send",
  "camera.fill": "camera-alt",
  "photo.fill": "photo",
  "xmark": "close",
  "xmark.circle.fill": "cancel",
  
  // Navigation arrows
  "chevron.left": "chevron-left",
  "chevron.right": "chevron-right",
  "chevron.left.forwardslash.chevron.right": "code",
  "arrow.left": "arrow-back",
  
  // Profile & Settings
  "gearshape.fill": "settings",
  "pencil": "edit",
  "trash.fill": "delete",
  
  // Misc
  "ellipsis": "more-horiz",
  "bubble.left.fill": "comment",
  "leaf.fill": "eco",
} as IconMapping;

/**
 * An icon component that uses native SF Symbols on iOS, and Material Icons on Android and web.
 */
export function IconSymbol({
  name,
  size = 24,
  color,
  style,
}: {
  name: IconSymbolName;
  size?: number;
  color: string | OpaqueColorValue;
  style?: StyleProp<TextStyle>;
  weight?: SymbolWeight;
}) {
  return <MaterialIcons color={color} size={size} name={MAPPING[name]} style={style} />;
}

export type { IconSymbolName };
