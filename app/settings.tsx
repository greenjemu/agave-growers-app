import { useRouter } from "expo-router";
import { Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ThemedText } from "@/components/themed-text";
import { ThemedView } from "@/components/themed-view";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { Colors, Spacing, Radius } from "@/constants/theme";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { useAuth } from "@/hooks/use-auth";

export default function SettingsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? "light"];
  const { logout } = useAuth();

  const handleLogout = async () => {
    await logout();
    router.replace("/(tabs)");
  };

  return (
    <ThemedView style={styles.container}>
      <View style={[styles.header, { paddingTop: Math.max(insets.top, Spacing.md), backgroundColor: colors.card }]}>
        <Pressable onPress={() => router.back()} style={styles.headerButton}>
          <IconSymbol name="chevron.left" size={24} color={colors.text} />
        </Pressable>
        <ThemedText type="defaultSemiBold">設定</ThemedText>
        <View style={styles.headerButton} />
      </View>

      <View style={styles.content}>
        <View style={styles.section}>
          <ThemedText type="subtitle" style={styles.sectionTitle}>アカウント</ThemedText>
          <Pressable
            style={[styles.menuItem, { backgroundColor: colors.card }]}
            onPress={() => router.push("/edit-profile")}
          >
            <IconSymbol name="person.fill" size={22} color={colors.tint} />
            <ThemedText style={styles.menuItemText}>プロフィール編集</ThemedText>
            <IconSymbol name="chevron.right" size={20} color={colors.textSecondary} />
          </Pressable>
        </View>

        <View style={styles.section}>
          <ThemedText type="subtitle" style={styles.sectionTitle}>アプリについて</ThemedText>
          <View style={[styles.menuItem, { backgroundColor: colors.card }]}>
            <IconSymbol name="leaf.fill" size={22} color={colors.tint} />
            <ThemedText style={styles.menuItemText}>バージョン</ThemedText>
            <ThemedText style={[styles.menuItemValue, { color: colors.textSecondary }]}>1.0.0</ThemedText>
          </View>
        </View>

        <View style={styles.section}>
          <Pressable
            style={[styles.logoutButton, { backgroundColor: colors.card }]}
            onPress={handleLogout}
          >
            <ThemedText style={[styles.logoutText, { color: colors.error }]}>ログアウト</ThemedText>
          </Pressable>
        </View>
      </View>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: Spacing.sm,
    paddingBottom: Spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "#E5E5E5",
  },
  headerButton: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  content: {
    flex: 1,
    padding: Spacing.md,
    gap: Spacing.lg,
  },
  section: {
    gap: Spacing.sm,
  },
  sectionTitle: {
    fontSize: 14,
    lineHeight: 20,
    marginLeft: Spacing.sm,
  },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.md,
    borderRadius: Radius.card,
    gap: Spacing.sm,
  },
  menuItemText: {
    flex: 1,
    fontSize: 16,
    lineHeight: 22,
  },
  menuItemValue: {
    fontSize: 16,
    lineHeight: 22,
  },
  logoutButton: {
    padding: Spacing.md,
    borderRadius: Radius.card,
    alignItems: "center",
  },
  logoutText: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: "600",
  },
});
