import { Image } from "expo-image";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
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
import { trpc } from "@/lib/trpc";

type PostItem = {
  id: number;
  imageUrl: string;
  variety: string | null;
  likesCount: number;
};

export default function UserProfileScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? "light"];
  const { isAuthenticated, user: currentUser } = useAuth();
  const [refreshing, setRefreshing] = useState(false);

  const userId = parseInt(id || "0", 10);
  const isOwnProfile = currentUser?.id === userId;

  const { data: profile, isLoading: profileLoading } = trpc.user.getProfile.useQuery(
    { userId },
    { enabled: !!userId }
  );

  const { data: posts, isLoading: postsLoading, refetch } = trpc.posts.byUser.useQuery(
    { userId },
    { enabled: !!userId }
  );

  const startConversationMutation = trpc.messages.startConversation.useMutation({
    onSuccess: (data) => {
      router.push(`/chat/${data.conversationId}` as any);
    },
  });

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  const handleMessage = () => {
    if (!isAuthenticated) {
      router.push("/login" as any);
      return;
    }
    startConversationMutation.mutate({ userId });
  };

  const renderGridItem = ({ item }: { item: PostItem }) => (
    <Pressable
      style={[styles.gridItem, { backgroundColor: colors.card }]}
      onPress={() => router.push(`/post/${item.id}` as any)}
    >
      <Image source={{ uri: item.imageUrl }} style={styles.gridImage} contentFit="cover" />
    </Pressable>
  );

  if (profileLoading) {
    return (
      <ThemedView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.tint} />
        </View>
      </ThemedView>
    );
  }

  if (!profile) {
    return (
      <ThemedView style={styles.container}>
        <View style={[styles.header, { paddingTop: Math.max(insets.top, Spacing.md), backgroundColor: colors.card }]}>
          <Pressable onPress={() => router.back()} style={styles.headerButton}>
            <IconSymbol name="chevron.left" size={24} color={colors.text} />
          </Pressable>
          <ThemedText type="defaultSemiBold">プロフィール</ThemedText>
          <View style={styles.headerButton} />
        </View>
        <View style={styles.emptyContainer}>
          <ThemedText style={{ color: colors.textSecondary }}>ユーザーが見つかりません</ThemedText>
        </View>
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.container}>
      <View style={[styles.header, { paddingTop: Math.max(insets.top, Spacing.md), backgroundColor: colors.card }]}>
        <Pressable onPress={() => router.back()} style={styles.headerButton}>
          <IconSymbol name="chevron.left" size={24} color={colors.text} />
        </Pressable>
        <ThemedText type="defaultSemiBold">{profile.name || "ユーザー"}</ThemedText>
        <View style={styles.headerButton} />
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
              {profile.avatarUrl ? (
                <Image source={{ uri: profile.avatarUrl }} style={styles.avatarImage} />
              ) : (
                <IconSymbol name="person.fill" size={48} color={colors.textSecondary} />
              )}
            </View>
            <ThemedText type="title" style={styles.userName}>
              {profile.name || "名前未設定"}
            </ThemedText>
            {profile.bio && (
              <ThemedText style={[styles.userBio, { color: colors.textSecondary }]}>
                {profile.bio}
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
            {!isOwnProfile && (
              <View style={styles.actionButtons}>
                <Pressable
                  style={[styles.messageButton, { backgroundColor: colors.tint }]}
                  onPress={handleMessage}
                  disabled={startConversationMutation.isPending}
                >
                  {startConversationMutation.isPending ? (
                    <ActivityIndicator color="#FFFFFF" size="small" />
                  ) : (
                    <>
                      <IconSymbol name="message.fill" size={18} color="#FFFFFF" />
                      <ThemedText style={styles.messageButtonText}>メッセージ</ThemedText>
                    </>
                  )}
                </Pressable>
              </View>
            )}
            <View style={styles.sectionHeader}>
              <ThemedText type="subtitle">投稿</ThemedText>
            </View>
          </View>
        }
        ListEmptyComponent={
          postsLoading ? (
            <View style={styles.emptyLoadingContainer}>
              <ActivityIndicator size="large" color={colors.tint} />
            </View>
          ) : (
            <View style={styles.emptyPostsContainer}>
              <IconSymbol name="leaf.fill" size={48} color={colors.textDisabled} />
              <ThemedText style={[styles.emptyText, { color: colors.textSecondary }]}>
                まだ投稿がありません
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
  loadingContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyContainer: {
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
  userBio: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: "center",
    paddingHorizontal: Spacing.lg,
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
  messageButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.button,
  },
  messageButtonText: {
    color: "#FFFFFF",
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
  emptyPostsContainer: {
    alignItems: "center",
    paddingTop: Spacing.xl,
    gap: Spacing.sm,
  },
  emptyText: {
    fontSize: 16,
    lineHeight: 22,
  },
});
