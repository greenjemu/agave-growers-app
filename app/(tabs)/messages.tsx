import { Image } from "expo-image";
import { useRouter } from "expo-router";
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

type ConversationItem = {
  id: number;
  otherUser: { id: number; name: string | null; avatarUrl: string | null } | null;
  lastMessage: { content: string; createdAt: Date; isRead: number } | null;
  lastMessageAt: Date;
};

function formatTime(date: Date): string {
  const now = new Date();
  const d = new Date(date);
  const diff = now.getTime() - d.getTime();
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  
  if (days === 0) {
    return d.toLocaleTimeString("ja-JP", { hour: "2-digit", minute: "2-digit" });
  } else if (days === 1) {
    return "昨日";
  } else if (days < 7) {
    return `${days}日前`;
  } else {
    return d.toLocaleDateString("ja-JP", { month: "short", day: "numeric" });
  }
}

function ConversationCard({ conversation, onPress }: { conversation: ConversationItem; onPress: () => void }) {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? "light"];
  const isUnread = conversation.lastMessage && !conversation.lastMessage.isRead;

  return (
    <Pressable onPress={onPress} style={[styles.conversationCard, { backgroundColor: colors.card }]}>
      <View style={[styles.avatar, { backgroundColor: colors.elevated }]}>
        {conversation.otherUser?.avatarUrl ? (
          <Image source={{ uri: conversation.otherUser.avatarUrl }} style={styles.avatarImage} />
        ) : (
          <IconSymbol name="person.fill" size={24} color={colors.textSecondary} />
        )}
      </View>
      <View style={styles.conversationContent}>
        <View style={styles.conversationHeader}>
          <ThemedText type="defaultSemiBold" numberOfLines={1} style={styles.userName}>
            {conversation.otherUser?.name || "匿名ユーザー"}
          </ThemedText>
          <ThemedText style={[styles.timeText, { color: colors.textSecondary }]}>
            {formatTime(conversation.lastMessageAt)}
          </ThemedText>
        </View>
        <View style={styles.messageRow}>
          <ThemedText
            numberOfLines={1}
            style={[
              styles.lastMessage,
              { color: isUnread ? colors.text : colors.textSecondary },
              isUnread && styles.unreadMessage,
            ]}
          >
            {conversation.lastMessage?.content || "メッセージはありません"}
          </ThemedText>
          {isUnread && <View style={[styles.unreadDot, { backgroundColor: colors.tint }]} />}
        </View>
      </View>
    </Pressable>
  );
}

export default function MessagesScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? "light"];
  const { isAuthenticated, loading: authLoading } = useAuth();
  const [refreshing, setRefreshing] = useState(false);

  const { data: conversations, isLoading, refetch } = trpc.messages.conversations.useQuery(undefined, {
    enabled: isAuthenticated,
  });

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  if (authLoading) {
    return (
      <ThemedView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.tint} />
        </View>
      </ThemedView>
    );
  }

  if (!isAuthenticated) {
    return (
      <ThemedView style={styles.container}>
        <View style={[styles.header, { paddingTop: Math.max(insets.top, Spacing.md), backgroundColor: colors.card }]}>
          <ThemedText type="title" style={styles.headerTitle}>メッセージ</ThemedText>
        </View>
        <View style={styles.loginPrompt}>
          <IconSymbol name="message.fill" size={64} color={colors.textDisabled} />
          <ThemedText style={[styles.loginText, { color: colors.textSecondary }]}>
            メッセージを見るにはログインが必要です
          </ThemedText>
          <Pressable
            style={[styles.loginButton, { backgroundColor: colors.tint }]}
            onPress={() => router.push("/login" as any)}
          >
            <ThemedText style={styles.loginButtonText}>ログイン</ThemedText>
          </Pressable>
        </View>
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.container}>
      <View style={[styles.header, { paddingTop: Math.max(insets.top, Spacing.md), backgroundColor: colors.card }]}>
        <ThemedText type="title" style={styles.headerTitle}>メッセージ</ThemedText>
      </View>

      {isLoading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.tint} />
        </View>
      ) : (
        <FlatList
          data={conversations as ConversationItem[] | undefined}
          keyExtractor={(item) => item.id.toString()}
          renderItem={({ item }) => (
            <ConversationCard
              conversation={item}
              onPress={() => router.push(`/chat/${item.id}` as any)}
            />
          )}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.tint} />
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <IconSymbol name="message.fill" size={64} color={colors.textDisabled} />
              <ThemedText style={[styles.emptyText, { color: colors.textSecondary }]}>
                メッセージはありません
              </ThemedText>
              <ThemedText style={[styles.emptySubtext, { color: colors.textDisabled }]}>
                他のユーザーのプロフィールからメッセージを送れます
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
  conversationCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "#E5E5E5",
    gap: Spacing.sm,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  avatarImage: {
    width: 56,
    height: 56,
  },
  conversationContent: {
    flex: 1,
    gap: 4,
  },
  conversationHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  userName: {
    flex: 1,
    marginRight: Spacing.sm,
  },
  timeText: {
    fontSize: 12,
    lineHeight: 16,
  },
  messageRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  lastMessage: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
  },
  unreadMessage: {
    fontWeight: "600",
  },
  unreadDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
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
    textAlign: "center",
    paddingHorizontal: Spacing.xl,
  },
  loginPrompt: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.md,
    padding: Spacing.xl,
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
  },
  loginButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    lineHeight: 22,
    fontWeight: "600",
  },
});
