import { Image } from "expo-image";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  TextInput,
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

type CommentItem = {
  id: number;
  content: string;
  createdAt: Date;
  user: { id: number; name: string | null; avatarUrl: string | null } | null;
};

function formatDate(date: Date): string {
  const d = new Date(date);
  return d.toLocaleDateString("ja-JP", { year: "numeric", month: "short", day: "numeric" });
}

export default function PostDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? "light"];
  const { isAuthenticated, user } = useAuth();
  const [commentText, setCommentText] = useState("");

  const { data: post, isLoading, refetch } = trpc.posts.getById.useQuery(
    { id: parseInt(id || "0", 10) },
    { enabled: !!id }
  );

  const likeMutation = trpc.posts.toggleLike.useMutation({
    onSuccess: () => refetch(),
  });

  const commentMutation = trpc.posts.addComment.useMutation({
    onSuccess: () => {
      setCommentText("");
      refetch();
    },
    onError: (error) => {
      Alert.alert("エラー", error.message);
    },
  });

  const deleteMutation = trpc.posts.delete.useMutation({
    onSuccess: () => {
      router.back();
    },
    onError: (error) => {
      Alert.alert("エラー", error.message);
    },
  });

  const handleLike = () => {
    if (!isAuthenticated) {
      router.push("/login" as any);
      return;
    }
    likeMutation.mutate({ postId: parseInt(id || "0", 10) });
  };

  const handleComment = () => {
    if (!isAuthenticated) {
      router.push("/login" as any);
      return;
    }
    if (!commentText.trim()) return;
    commentMutation.mutate({
      postId: parseInt(id || "0", 10),
      content: commentText.trim(),
    });
  };

  const handleDelete = () => {
    Alert.alert(
      "投稿を削除",
      "この投稿を削除してもよろしいですか？",
      [
        { text: "キャンセル", style: "cancel" },
        {
          text: "削除",
          style: "destructive",
          onPress: () => deleteMutation.mutate({ id: parseInt(id || "0", 10) }),
        },
      ]
    );
  };

  const handleMessage = useCallback(async () => {
    if (!isAuthenticated) {
      router.push("/login" as any);
      return;
    }
    if (post?.user?.id) {
      router.push(`/user/${post.user.id}` as any);
    }
  }, [isAuthenticated, post, router]);

  const renderComment = ({ item }: { item: CommentItem }) => (
    <View style={[styles.commentItem, { borderBottomColor: colors.border }]}>
      <Pressable
        onPress={() => item.user && router.push(`/user/${item.user.id}` as any)}
        style={[styles.commentAvatar, { backgroundColor: colors.elevated }]}
      >
        {item.user?.avatarUrl ? (
          <Image source={{ uri: item.user.avatarUrl }} style={styles.commentAvatarImage} />
        ) : (
          <IconSymbol name="person.fill" size={16} color={colors.textSecondary} />
        )}
      </Pressable>
      <View style={styles.commentContent}>
        <ThemedText type="defaultSemiBold" style={styles.commentUserName}>
          {item.user?.name || "匿名ユーザー"}
        </ThemedText>
        <ThemedText style={styles.commentText}>{item.content}</ThemedText>
      </View>
    </View>
  );

  if (isLoading) {
    return (
      <ThemedView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.tint} />
        </View>
      </ThemedView>
    );
  }

  if (!post) {
    return (
      <ThemedView style={styles.container}>
        <View style={[styles.header, { paddingTop: Math.max(insets.top, Spacing.md), backgroundColor: colors.card }]}>
          <Pressable onPress={() => router.back()} style={styles.headerButton}>
            <IconSymbol name="chevron.left" size={24} color={colors.text} />
          </Pressable>
          <ThemedText type="defaultSemiBold">投稿</ThemedText>
          <View style={styles.headerButton} />
        </View>
        <View style={styles.emptyContainer}>
          <ThemedText style={{ color: colors.textSecondary }}>投稿が見つかりません</ThemedText>
        </View>
      </ThemedView>
    );
  }

  const isOwner = user?.id === post.userId;

  return (
    <ThemedView style={styles.container}>
      <View style={[styles.header, { paddingTop: Math.max(insets.top, Spacing.md), backgroundColor: colors.card }]}>
        <Pressable onPress={() => router.back()} style={styles.headerButton}>
          <IconSymbol name="chevron.left" size={24} color={colors.text} />
        </Pressable>
        <ThemedText type="defaultSemiBold">投稿</ThemedText>
        {isOwner ? (
          <Pressable onPress={handleDelete} style={styles.headerButton}>
            <IconSymbol name="trash.fill" size={20} color={colors.error} />
          </Pressable>
        ) : (
          <View style={styles.headerButton} />
        )}
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.content}
        keyboardVerticalOffset={0}
      >
        <FlatList
          data={post.comments as CommentItem[]}
          keyExtractor={(item) => item.id.toString()}
          renderItem={renderComment}
          ListHeaderComponent={
            <View>
              <Pressable
                onPress={() => post.user && router.push(`/user/${post.user.id}` as any)}
                style={styles.postHeader}
              >
                <View style={[styles.avatar, { backgroundColor: colors.elevated }]}>
                  {post.user?.avatarUrl ? (
                    <Image source={{ uri: post.user.avatarUrl }} style={styles.avatarImage} />
                  ) : (
                    <IconSymbol name="person.fill" size={20} color={colors.textSecondary} />
                  )}
                </View>
                <View style={styles.headerText}>
                  <ThemedText type="defaultSemiBold">{post.user?.name || "匿名ユーザー"}</ThemedText>
                  <ThemedText style={[styles.dateText, { color: colors.textSecondary }]}>
                    {formatDate(post.createdAt)}
                  </ThemedText>
                </View>
                {!isOwner && (
                  <Pressable
                    onPress={handleMessage}
                    style={[styles.messageButton, { backgroundColor: colors.elevated }]}
                  >
                    <IconSymbol name="message.fill" size={18} color={colors.tint} />
                  </Pressable>
                )}
              </Pressable>

              <Image source={{ uri: post.imageUrl }} style={styles.postImage} contentFit="cover" />

              <View style={styles.postActions}>
                <Pressable onPress={handleLike} style={styles.actionButton}>
                  <IconSymbol
                    name={post.isLiked ? "heart.fill" : "heart"}
                    size={28}
                    color={post.isLiked ? colors.like : colors.icon}
                  />
                  <ThemedText style={styles.actionCount}>{post.likesCount}</ThemedText>
                </Pressable>
                <View style={styles.actionButton}>
                  <IconSymbol name="bubble.left.fill" size={26} color={colors.icon} />
                  <ThemedText style={styles.actionCount}>{post.commentsCount}</ThemedText>
                </View>
              </View>

              {post.variety && (
                <View style={styles.varietyContainer}>
                  <View style={[styles.varietyTag, { backgroundColor: colors.tint }]}>
                    <ThemedText style={styles.varietyText}>{post.variety}</ThemedText>
                  </View>
                </View>
              )}

              {post.description && (
                <View style={styles.descriptionContainer}>
                  <ThemedText style={styles.description}>{post.description}</ThemedText>
                </View>
              )}

              <View style={[styles.commentsHeader, { borderTopColor: colors.border }]}>
                <ThemedText type="subtitle">コメント ({post.commentsCount})</ThemedText>
              </View>
            </View>
          }
          ListEmptyComponent={
            <View style={styles.noComments}>
              <ThemedText style={{ color: colors.textSecondary }}>まだコメントはありません</ThemedText>
            </View>
          }
          contentContainerStyle={styles.listContent}
        />

        <View style={[styles.commentInputContainer, { backgroundColor: colors.card, paddingBottom: Math.max(insets.bottom, Spacing.sm) }]}>
          <TextInput
            style={[styles.commentInput, { backgroundColor: colors.elevated, color: colors.text }]}
            placeholder="コメントを入力..."
            placeholderTextColor={colors.textDisabled}
            value={commentText}
            onChangeText={setCommentText}
            multiline
          />
          <Pressable
            onPress={handleComment}
            disabled={!commentText.trim() || commentMutation.isPending}
            style={[
              styles.sendButton,
              { backgroundColor: colors.tint },
              (!commentText.trim() || commentMutation.isPending) && styles.sendButtonDisabled,
            ]}
          >
            {commentMutation.isPending ? (
              <ActivityIndicator color="#FFFFFF" size="small" />
            ) : (
              <IconSymbol name="paperplane.fill" size={20} color="#FFFFFF" />
            )}
          </Pressable>
        </View>
      </KeyboardAvoidingView>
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
  content: {
    flex: 1,
  },
  listContent: {
    flexGrow: 1,
  },
  postHeader: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.md,
    gap: Spacing.sm,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  avatarImage: {
    width: 44,
    height: 44,
  },
  headerText: {
    flex: 1,
  },
  dateText: {
    fontSize: 12,
    lineHeight: 16,
  },
  messageButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  postImage: {
    width: "100%",
    aspectRatio: 1,
  },
  postActions: {
    flexDirection: "row",
    padding: Spacing.md,
    gap: Spacing.lg,
  },
  actionButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  actionCount: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: "500",
  },
  varietyContainer: {
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.sm,
  },
  varietyTag: {
    alignSelf: "flex-start",
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: 12,
  },
  varietyText: {
    color: "#FFFFFF",
    fontSize: 14,
    lineHeight: 20,
    fontWeight: "500",
  },
  descriptionContainer: {
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.md,
  },
  description: {
    fontSize: 16,
    lineHeight: 24,
  },
  commentsHeader: {
    padding: Spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  noComments: {
    padding: Spacing.lg,
    alignItems: "center",
  },
  commentItem: {
    flexDirection: "row",
    padding: Spacing.md,
    gap: Spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  commentAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  commentAvatarImage: {
    width: 32,
    height: 32,
  },
  commentContent: {
    flex: 1,
    gap: 2,
  },
  commentUserName: {
    fontSize: 14,
    lineHeight: 20,
  },
  commentText: {
    fontSize: 14,
    lineHeight: 20,
  },
  commentInputContainer: {
    flexDirection: "row",
    alignItems: "flex-end",
    padding: Spacing.sm,
    gap: Spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "#E5E5E5",
  },
  commentInput: {
    flex: 1,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.button,
    fontSize: 16,
    lineHeight: 22,
    maxHeight: 100,
  },
  sendButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  sendButtonDisabled: {
    opacity: 0.5,
  },
});
