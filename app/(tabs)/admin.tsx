import { useRouter } from "expo-router";
import { useCallback, useState, useEffect } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Image } from "expo-image";

import { ThemedText } from "@/components/themed-text";
import { ThemedView } from "@/components/themed-view";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { Colors, Spacing, Radius } from "@/constants/theme";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { useAuth } from "@/hooks/use-auth";
import { trpc } from "@/lib/trpc";

type ConsultationPost = {
  id: number;
  userId: number;
  imageUrl: string;
  variety: string | null;
  description: string | null;
  userName: string;
  userEmail: string;
  createdAt: string;
  needsAdvice: number;
  likesCount: number;
  commentsCount: number;
};

export default function AdminScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? "light"];
  const { user, isAdmin, loading: authLoading } = useAuth();
  const [refreshing, setRefreshing] = useState(false);

  // 管理者でない場合は表示しない
  if (!authLoading && !isAdmin) {
    return (
      <ThemedView style={styles.container}>
        <View style={[styles.header, { paddingTop: Math.max(insets.top, Spacing.md), backgroundColor: colors.card }]}>
          <ThemedText type="title" style={styles.headerTitle}>管理画面</ThemedText>
        </View>
        <View style={styles.accessDeniedContainer}>
          <IconSymbol name="lock.fill" size={64} color={colors.textDisabled} />
          <ThemedText style={[styles.accessDeniedText, { color: colors.textSecondary }]}>
            管理者のみアクセス可能です
          </ThemedText>
        </View>
      </ThemedView>
    );
  }

  if (authLoading) {
    return (
      <ThemedView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.tint} />
        </View>
      </ThemedView>
    );
  }

  // 相談中の投稿を取得（needsAdvice = 1）
  const { data: posts, isLoading: postsLoading, refetch } = trpc.posts.consultations.useQuery();

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  const renderPostItem = ({ item }: { item: ConsultationPost }) => (
    <Pressable
      style={[styles.postCard, { backgroundColor: colors.card }]}
      onPress={() => router.push(`/post/${item.id}` as any)}
    >
      <View style={styles.postHeader}>
        <View style={styles.userInfo}>
          <ThemedText type="defaultSemiBold" style={styles.userName}>
            {item.userName}
          </ThemedText>
          <ThemedText style={[styles.userEmail, { color: colors.textSecondary }]}>
            {item.userEmail}
          </ThemedText>
        </View>
        <View style={[styles.consultationBadge, { backgroundColor: colors.tint }]}>
          <ThemedText style={styles.consultationBadgeText}>相談中</ThemedText>
        </View>
      </View>

      <Image source={{ uri: item.imageUrl }} style={styles.postImage} contentFit="cover" />

      <View style={styles.postContent}>
        {item.variety && (
          <ThemedText type="defaultSemiBold" style={styles.variety}>
            {item.variety}
          </ThemedText>
        )}
        {item.description && (
          <ThemedText style={[styles.description, { color: colors.textSecondary }]} numberOfLines={3}>
            {item.description}
          </ThemedText>
        )}
      </View>

      <View style={styles.postFooter}>
        <View style={styles.statsContainer}>
          <View style={styles.stat}>
            <IconSymbol name="heart.fill" size={16} color={colors.tint} />
            <ThemedText style={[styles.statText, { color: colors.textSecondary }]}>
              {item.likesCount}
            </ThemedText>
          </View>
          <View style={styles.stat}>
            <IconSymbol name="bubble.right.fill" size={16} color={colors.tint} />
            <ThemedText style={[styles.statText, { color: colors.textSecondary }]}>
              {item.commentsCount}
            </ThemedText>
          </View>
        </View>
        <Pressable
          style={[styles.adviceButton, { backgroundColor: colors.tint }]}
          onPress={() => router.push(`/post/${item.id}` as any)}
        >
          <ThemedText style={styles.adviceButtonText}>アドバイスを追加</ThemedText>
        </Pressable>
      </View>
    </Pressable>
  );

  return (
    <ThemedView style={styles.container}>
      <View style={[styles.header, { paddingTop: Math.max(insets.top, Spacing.md), backgroundColor: colors.card }]}>
        <ThemedText type="title" style={styles.headerTitle}>管理画面</ThemedText>
      </View>

      <FlatList
        data={posts as ConsultationPost[] | undefined}
        keyExtractor={(item) => item.id.toString()}
        renderItem={renderPostItem}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.tint} />
        }
        ListHeaderComponent={
          <View style={styles.statsSection}>
            <ThemedText type="subtitle" style={styles.sectionTitle}>
              相談中の投稿
            </ThemedText>
            <ThemedText style={[styles.statsText, { color: colors.textSecondary }]}>
              {posts?.length ?? 0}件の相談が待機中です
            </ThemedText>
          </View>
        }
        ListEmptyComponent={
          postsLoading ? (
            <View style={styles.emptyLoadingContainer}>
              <ActivityIndicator size="large" color={colors.tint} />
            </View>
          ) : (
            <View style={styles.emptyContainer}>
              <IconSymbol name="checkmark.circle.fill" size={48} color={colors.textDisabled} />
              <ThemedText style={[styles.emptyText, { color: colors.textSecondary }]}>
                相談待機中の投稿はありません
              </ThemedText>
            </View>
          )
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
  accessDeniedContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.md,
    padding: Spacing.xl,
  },
  accessDeniedText: {
    fontSize: 16,
    lineHeight: 22,
    textAlign: "center",
  },
  listContent: {
    flexGrow: 1,
    padding: Spacing.md,
    gap: Spacing.md,
  },
  statsSection: {
    marginBottom: Spacing.lg,
  },
  sectionTitle: {
    fontSize: 20,
    lineHeight: 28,
    marginBottom: Spacing.sm,
  },
  statsText: {
    fontSize: 14,
    lineHeight: 20,
  },
  postCard: {
    borderRadius: Radius.card,
    overflow: "hidden",
    marginBottom: Spacing.md,
  },
  postHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: Spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "#E5E5E5",
  },
  userInfo: {
    flex: 1,
  },
  userName: {
    fontSize: 16,
    lineHeight: 22,
    marginBottom: Spacing.xs,
  },
  userEmail: {
    fontSize: 12,
    lineHeight: 16,
  },
  consultationBadge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: Radius.button,
  },
  consultationBadgeText: {
    color: "#FFFFFF",
    fontSize: 12,
    lineHeight: 16,
    fontWeight: "600",
  },
  postImage: {
    width: "100%",
    height: 240,
  },
  postContent: {
    padding: Spacing.md,
    gap: Spacing.sm,
  },
  variety: {
    fontSize: 16,
    lineHeight: 22,
  },
  description: {
    fontSize: 14,
    lineHeight: 20,
  },
  postFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.md,
    gap: Spacing.md,
  },
  statsContainer: {
    flexDirection: "row",
    gap: Spacing.md,
  },
  stat: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
  },
  statText: {
    fontSize: 12,
    lineHeight: 16,
  },
  adviceButton: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.button,
  },
  adviceButtonText: {
    color: "#FFFFFF",
    fontSize: 12,
    lineHeight: 16,
    fontWeight: "600",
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
    textAlign: "center",
  },
});
