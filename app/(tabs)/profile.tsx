import { Image } from "expo-image";
import { useRouter } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { useCallback, useState, useEffect } from "react";
import {
  ActivityIndicator,
  FlatList,
  Platform,
  Pressable,
  RefreshControl,
  StyleSheet,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ThemedText } from "@/components/themed-text";
import { ThemedView } from "@/components/themed-view";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { Colors, Spacing, Radius } from "@/constants/theme";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { useAuth } from "@/hooks/use-auth";
import { getLoginUrl } from "@/constants/oauth";
import { trpc } from "@/lib/trpc";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as AuthLib from "@/lib/auth";


type PostItem = {
  id: number;
  imageUrl: string;
  variety: string | null;
  likesCount: number;
};

export default function ProfileScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? "light"];
  const { user, isAuthenticated, loading: authLoading, logout } = useAuth();
  const [refreshing, setRefreshing] = useState(false);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [demoUser, setDemoUser] = useState<any>(null);

  // デモモード判定
  useEffect(() => {
    const checkDemoMode = async () => {
      const demoMode = await AsyncStorage.getItem("is_demo_mode");
      if (demoMode === "true") {
        setIsDemoMode(true);
        const user = await AuthLib.getUserInfo();
        setDemoUser(user);
      }
    };
    checkDemoMode();
  }, []);

  const { data: posts, isLoading: postsLoading, refetch } = trpc.posts.byUser.useQuery(
    { userId: user?.id ?? 0 },
    { enabled: isAuthenticated && !!user?.id }
  );

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  const handleLogin = async () => {
    try {
      setIsLoggingIn(true);
      const loginUrl = getLoginUrl();

      if (Platform.OS === "web") {
        window.location.href = loginUrl;
        return;
      }

      const result = await WebBrowser.openAuthSessionAsync(loginUrl, undefined, {
        preferEphemeralSession: false,
        showInRecents: true,
      });

      if (result.type === "success" && result.url) {
        let url: URL;
        if (result.url.startsWith("exp://") || result.url.startsWith("exps://")) {
          const urlStr = result.url.replace(/^exp(s)?:\/\//, "http://");
          url = new URL(urlStr);
        } else {
          url = new URL(result.url);
        }

        const code = url.searchParams.get("code");
        const state = url.searchParams.get("state");

        if (code && state) {
          router.push({
            pathname: "/oauth/callback" as any,
            params: { code, state },
          });
        }
      }
    } catch (error) {
      console.error("[Auth] Login error:", error);
    } finally {
      setIsLoggingIn(false);
    }
  };

  const renderGridItem = ({ item }: { item: PostItem }) => (
    <Pressable
      style={[styles.gridItem, { backgroundColor: colors.card }]}
      onPress={() => router.push(`/post/${item.id}` as any)}
    >
      <Image source={{ uri: item.imageUrl }} style={styles.gridImage} contentFit="cover" />
    </Pressable>
  );

  if (authLoading) {
    return (
      <ThemedView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.tint} />
        </View>
      </ThemedView>
    );
  }

  if (!isAuthenticated && !isDemoMode) {
    return (
      <ThemedView style={styles.container}>
        <View style={[styles.header, { paddingTop: Math.max(insets.top, Spacing.md), backgroundColor: colors.card }]}>
          <ThemedText type="title" style={styles.headerTitle}>プロフィール</ThemedText>
        </View>
        <View style={styles.loginPrompt}>
          <View style={[styles.largeAvatar, { backgroundColor: colors.elevated }]}>
            <IconSymbol name="person.fill" size={64} color={colors.textDisabled} />
          </View>
          <ThemedText style={[styles.loginText, { color: colors.textSecondary }]}>
            ログインして自分のコレクションを管理しましょう
          </ThemedText>
          <Pressable
            style={[styles.loginButton, { backgroundColor: colors.tint }, isLoggingIn && styles.buttonDisabled]}
            onPress={handleLogin}
            disabled={isLoggingIn}
          >
            {isLoggingIn ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <ThemedText style={styles.loginButtonText}>ログイン</ThemedText>
            )}
          </Pressable>
          {isDemoMode && demoUser && (
            <Pressable
              style={[styles.editButton, { backgroundColor: colors.tint }]}
              onPress={() => router.push("/edit-profile" as any)}
            >
              <ThemedText style={styles.editButtonText}>プロフィール編集</ThemedText>
            </Pressable>
          )}
        </View>
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.container}>
      <View style={[styles.header, { paddingTop: Math.max(insets.top, Spacing.md), backgroundColor: colors.card }]}>
        <ThemedText type="title" style={styles.headerTitle}>プロフィール</ThemedText>
        <Pressable onPress={() => router.push("/settings" as any)}>
          <IconSymbol name="gearshape.fill" size={24} color={colors.icon} />
        </Pressable>
      </View>

      <FlatList
        data={posts as PostItem[] | undefined}
        keyExtractor={(item) => item.id.toString()}
        renderItem={renderGridItem}
        numColumns={3}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.tint} />
        }
        ListHeaderComponent={
          <View style={styles.profileSection}>
            <View style={[styles.avatarContainer, { backgroundColor: colors.elevated }]}>
              {(user as any)?.avatarUrl ? (
                <Image source={{ uri: (user as any).avatarUrl }} style={styles.avatarImage} />
              ) : (
                <IconSymbol name="person.fill" size={48} color={colors.textSecondary} />
              )}
            </View>
            <ThemedText type="title" style={styles.userName}>
              {user?.name || "名前未設定"}
            </ThemedText>
            {user?.email && (
              <ThemedText style={[styles.userEmail, { color: colors.textSecondary }]}>
                {user.email}
              </ThemedText>
            )}
            <View style={styles.statsRow}>
              <View style={styles.statItem}>
                <ThemedText type="defaultSemiBold" style={styles.statNumber}>
                  {posts?.length ?? 0}
                </ThemedText>
                <ThemedText style={[styles.statLabel, { color: colors.textSecondary }]}>投稿</ThemedText>
              </View>
            </View>
            <View style={styles.actionButtons}>
              <Pressable
                style={[styles.editButton, { borderColor: colors.border }]}
                onPress={() => router.push("/edit-profile" as any)}
              >
                <ThemedText style={styles.editButtonText}>プロフィールを編集</ThemedText>
              </Pressable>
            </View>
            <View style={styles.sectionHeader}>
              <ThemedText type="subtitle">マイコレクション</ThemedText>
            </View>
          </View>
        }
        ListEmptyComponent={
          postsLoading ? (
            <View style={styles.emptyLoadingContainer}>
              <ActivityIndicator size="large" color={colors.tint} />
            </View>
          ) : (
            <View style={styles.emptyContainer}>
              <IconSymbol name="leaf.fill" size={48} color={colors.textDisabled} />
              <ThemedText style={[styles.emptyText, { color: colors.textSecondary }]}>
                まだ投稿がありません
              </ThemedText>
              <Pressable
                style={[styles.createPostButton, { backgroundColor: colors.tint }]}
                onPress={() => router.push("/create-post" as any)}
              >
                <ThemedText style={styles.createPostButtonText}>最初の投稿を作成</ThemedText>
              </Pressable>
            </View>
          )
        }
        ListFooterComponent={
          <View style={styles.footer}>
            <Pressable style={styles.logoutButton} onPress={logout}>
              <ThemedText style={[styles.logoutText, { color: colors.error }]}>ログアウト</ThemedText>
            </Pressable>
          </View>
        }
      />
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
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "#E5E5E5",
  },
  headerTitle: {
    fontSize: 28,
    lineHeight: 36,
  },
  loadingContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  listContent: {
    flexGrow: 1,
  },
  profileSection: {
    alignItems: "center",
    padding: Spacing.lg,
    gap: Spacing.sm,
  },
  avatarContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  avatarImage: {
    width: 100,
    height: 100,
  },
  userName: {
    fontSize: 24,
    lineHeight: 32,
  },
  userEmail: {
    fontSize: 14,
    lineHeight: 20,
  },
  statsRow: {
    flexDirection: "row",
    gap: Spacing.xl,
    marginTop: Spacing.sm,
  },
  statItem: {
    alignItems: "center",
  },
  statNumber: {
    fontSize: 20,
    lineHeight: 28,
  },
  statLabel: {
    fontSize: 12,
    lineHeight: 16,
  },
  actionButtons: {
    flexDirection: "row",
    gap: Spacing.sm,
    marginTop: Spacing.md,
  },
  editButton: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.button,
    borderWidth: 1,
  },
  editButtonText: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: "600",
  },
  sectionHeader: {
    width: "100%",
    marginTop: Spacing.lg,
    paddingBottom: Spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "#E5E5E5",
  },
  gridItem: {
    flex: 1 / 3,
    aspectRatio: 1,
    margin: 1,
  },
  gridImage: {
    width: "100%",
    height: "100%",
  },
  emptyLoadingContainer: {
    paddingTop: Spacing.xl,
    alignItems: "center",
  },
  emptyContainer: {
    alignItems: "center",
    paddingTop: Spacing.xl,
    gap: Spacing.sm,
  },
  emptyText: {
    fontSize: 16,
    lineHeight: 22,
  },
  createPostButton: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.button,
    marginTop: Spacing.sm,
  },
  createPostButtonText: {
    color: "#FFFFFF",
    fontSize: 14,
    lineHeight: 20,
    fontWeight: "600",
  },
  footer: {
    padding: Spacing.xl,
    alignItems: "center",
  },
  logoutButton: {
    paddingVertical: Spacing.sm,
  },
  logoutText: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: "500",
  },
  loginPrompt: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.md,
    padding: Spacing.xl,
  },
  largeAvatar: {
    width: 120,
    height: 120,
    borderRadius: 60,
    alignItems: "center",
    justifyContent: "center",
  },
  loginText: {
    fontSize: 16,
    lineHeight: 22,
    textAlign: "center",
  },
  loginButton: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.button,
    minWidth: 120,
    alignItems: "center",
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  loginButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    lineHeight: 22,
    fontWeight: "600",
  },
});
