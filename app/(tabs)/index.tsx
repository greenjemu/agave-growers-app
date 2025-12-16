import { Image } from "expo-image";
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

import { ThemedText } from "@/components/themed-text";
import { ThemedView } from "@/components/themed-view";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { Colors, Spacing, Radius } from "@/constants/theme";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/hooks/use-auth";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as AuthLib from "@/lib/auth";


type PostWithUser = {
  id: number;
  imageUrl: string;
  variety: string | null;
  description: string | null;
  likesCount: number;
  commentsCount: number;
  createdAt: Date;
  user: { id: number; name: string | null; avatarUrl: string | null } | null;
  isLiked: boolean;
};

function PostCard({ post, onPress, onLike, onUserPress }: { 
  post: PostWithUser; 
  onPress: () => void;
  onLike: () => void;
  onUserPress: () => void;
}) {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? "light"];

  return (
    <Pressable onPress={onPress} style={[styles.postCard, { backgroundColor: colors.card }]}>
      <Pressable onPress={onUserPress} style={styles.postHeader}>
        <View style={[styles.avatar, { backgroundColor: colors.elevated }]}>
          {post.user?.avatarUrl ? (
            <Image source={{ uri: post.user.avatarUrl }} style={styles.avatarImage} />
          ) : (
            <IconSymbol name="person.fill" size={20} color={colors.textSecondary} />
          )}
        </View>
        <View style={styles.headerText}>
          <ThemedText type="defaultSemiBold">{post.user?.name || "匿名ユーザー"}</ThemedText>
          {post.variety && (
            <ThemedText style={[styles.variety, { color: colors.tint }]}>{post.variety}</ThemedText>
          )}
        </View>
      </Pressable>

      <Image source={{ uri: post.imageUrl }} style={styles.postImage} contentFit="cover" />

      <View style={styles.postActions}>
        <Pressable onPress={onLike} style={styles.actionButton}>
          <IconSymbol
            name={post.isLiked ? "heart.fill" : "heart"}
            size={24}
            color={post.isLiked ? colors.like : colors.icon}
          />
          <ThemedText style={styles.actionCount}>{post.likesCount}</ThemedText>
        </Pressable>
        <Pressable onPress={onPress} style={styles.actionButton}>
          <IconSymbol name="bubble.left.fill" size={22} color={colors.icon} />
          <ThemedText style={styles.actionCount}>{post.commentsCount}</ThemedText>
        </Pressable>
      </View>

      {post.description && (
        <ThemedText numberOfLines={2} style={styles.description}>
          {post.description}
        </ThemedText>
      )}
    </Pressable>
  );
}

export default function HomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? "light"];
  const { isAuthenticated } = useAuth();
  const [refreshing, setRefreshing] = useState(false);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [demoPosts, setDemoPosts] = useState<PostWithUser[]>([]);

  // デモモード判定とデモ投稿読み込み
  useEffect(() => {
    const loadDemoData = async () => {
      const demoMode = await AsyncStorage.getItem("is_demo_mode");
      setIsDemoMode(demoMode === "true");

      if (demoMode === "true") {
        const demoPostsData = await AsyncStorage.getItem("demo_posts");
        if (demoPostsData) {
          setDemoPosts(JSON.parse(demoPostsData));
        }
      }
    };
    loadDemoData();
  }, []);

  const { data: posts, isLoading, refetch } = trpc.posts.feed.useQuery();
  const likeMutation = trpc.posts.toggleLike.useMutation({
    onSuccess: () => refetch(),
  });

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    if (isDemoMode) {
      const demoPostsData = await AsyncStorage.getItem("demo_posts");
      if (demoPostsData) {
        setDemoPosts(JSON.parse(demoPostsData));
      }
    } else {
      await refetch();
    }
    setRefreshing(false);
  }, [refetch, isDemoMode]);

  const handleLike = (postId: number) => {
    if (!isAuthenticated) {
      router.push("/login");
      return;
    }
    likeMutation.mutate({ postId });
  };

  const renderPost = ({ item }: { item: PostWithUser }) => (
    <PostCard
      post={item}
      onPress={() => router.push(`/post/${item.id}`)}
      onLike={() => handleLike(item.id)}
      onUserPress={() => item.user && router.push(`/user/${item.user.id}`)}
    />
  );

  const handleDemoLogin = async () => {
    try {
      const demoUser = {
        id: 999,
        openId: "demo-user",
        name: "デモユーザー",
        email: "demo@agave.local",
        loginMethod: "demo",
        lastSignedIn: new Date(),
      };
      await AuthLib.setUserInfo(demoUser);
      await AsyncStorage.setItem("is_demo_mode", "true");
      setIsDemoMode(true);
    } catch (error) {
      console.error("[Demo] Login error:", error);
    }
  };

  return (
    <ThemedView style={styles.container}>
      <View style={[styles.header, { paddingTop: Math.max(insets.top, Spacing.md), backgroundColor: colors.card }]}>
        <View style={styles.headerContent}>
          <IconSymbol name="leaf.fill" size={28} color={colors.tint} />
          <ThemedText type="title" style={styles.headerTitle}>Green Jemu Garden</ThemedText>
        </View>
        <Pressable
          onPress={() => router.push("/create-post")}
          style={[styles.createButton, { backgroundColor: colors.tint }]}
        >
          <IconSymbol name="plus" size={24} color="#FFFFFF" />
        </Pressable>
      </View>

      {!isAuthenticated && !isDemoMode && (
        <View style={[styles.demoPrompt, { backgroundColor: colors.elevated }]}>
          <View style={styles.demoPromptContent}>
            <ThemedText type="defaultSemiBold" style={styles.demoPromptTitle}>デモで試す</ThemedText>
            <ThemedText style={[styles.demoPromptText, { color: colors.textSecondary }]}>
              ログインなしでアプリを体験できます
            </ThemedText>
          </View>
          <Pressable
            onPress={handleDemoLogin}
            style={[styles.demoPromptButton, { backgroundColor: colors.tint }]}
          >
            <ThemedText style={styles.demoPromptButtonText}>試す</ThemedText>
          </Pressable>
        </View>
      )}

      {isLoading && !isDemoMode ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.tint} />
        </View>
      ) : (
        <FlatList
          data={isDemoMode ? (demoPosts as PostWithUser[]) : (posts as PostWithUser[] | undefined)}
          keyExtractor={(item) => item.id.toString()}
          renderItem={renderPost}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.tint} />
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <IconSymbol name="leaf.fill" size={64} color={colors.textDisabled} />
              <ThemedText style={[styles.emptyText, { color: colors.textSecondary }]}>
                まだ投稿がありません
              </ThemedText>
              <ThemedText style={[styles.emptySubtext, { color: colors.textDisabled }]}>
                最初のアガベを投稿してみましょう
              </ThemedText>
            </View>
          }
        />
      )}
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
  headerContent: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  headerTitle: {
    fontSize: 24,
    lineHeight: 32,
  },
  createButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  loadingContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  listContent: {
    padding: Spacing.md,
    gap: Spacing.md,
  },
  postCard: {
    borderRadius: Radius.card,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  postHeader: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.sm,
    gap: Spacing.sm,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  avatarImage: {
    width: 40,
    height: 40,
  },
  headerText: {
    flex: 1,
  },
  variety: {
    fontSize: 12,
    lineHeight: 16,
  },
  postImage: {
    width: "100%",
    aspectRatio: 1,
  },
  postActions: {
    flexDirection: "row",
    padding: Spacing.sm,
    gap: Spacing.md,
  },
  actionButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  actionCount: {
    fontSize: 14,
    lineHeight: 20,
  },
  description: {
    paddingHorizontal: Spacing.sm,
    paddingBottom: Spacing.sm,
    fontSize: 14,
    lineHeight: 20,
  },
  emptyContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingTop: 100,
    gap: Spacing.sm,
  },
  emptyText: {
    fontSize: 18,
    lineHeight: 24,
    fontWeight: "600",
  },
  emptySubtext: {
    fontSize: 14,
    lineHeight: 20,
  },
  demoPrompt: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginHorizontal: Spacing.md,
    marginVertical: Spacing.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.card,
  },
  demoPromptContent: {
    flex: 1,
    gap: 4,
  },
  demoPromptTitle: {
    fontSize: 16,
    lineHeight: 22,
  },
  demoPromptText: {
    fontSize: 13,
    lineHeight: 18,
  },
  demoPromptButton: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.button,
    marginLeft: Spacing.sm,
  },
  demoPromptButtonText: {
    color: "#FFFFFF",
    fontSize: 14,
    lineHeight: 20,
    fontWeight: "600",
  },
});
