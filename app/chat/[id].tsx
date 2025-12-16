import { Image } from "expo-image";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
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

type MessageItem = {
  id: number;
  senderId: number;
  content: string;
  imageUrl: string | null;
  createdAt: Date;
};

function formatTime(date: Date): string {
  const d = new Date(date);
  return d.toLocaleTimeString("ja-JP", { hour: "2-digit", minute: "2-digit" });
}

export default function ChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? "light"];
  const { user } = useAuth();
  const [messageText, setMessageText] = useState("");
  const flatListRef = useRef<FlatList>(null);

  const conversationId = parseInt(id || "0", 10);

  const { data: conversations } = trpc.messages.conversations.useQuery();
  const currentConversation = conversations?.find((c) => c.id === conversationId);

  const { data: messages, isLoading, refetch } = trpc.messages.getMessages.useQuery(
    { conversationId },
    { enabled: !!conversationId }
  );

  const sendMutation = trpc.messages.send.useMutation({
    onSuccess: () => {
      setMessageText("");
      refetch();
    },
  });

  // Poll for new messages
  useEffect(() => {
    const interval = setInterval(() => {
      refetch();
    }, 5000);
    return () => clearInterval(interval);
  }, [refetch]);

  const handleSend = useCallback(() => {
    if (!messageText.trim()) return;
    sendMutation.mutate({
      conversationId,
      content: messageText.trim(),
    });
  }, [conversationId, messageText, sendMutation]);

  const renderMessage = ({ item }: { item: MessageItem }) => {
    const isOwn = item.senderId === user?.id;

    return (
      <View style={[styles.messageRow, isOwn && styles.messageRowOwn]}>
        <View
          style={[
            styles.messageBubble,
            isOwn
              ? [styles.messageBubbleOwn, { backgroundColor: colors.tint }]
              : [styles.messageBubbleOther, { backgroundColor: colors.elevated }],
          ]}
        >
          {item.imageUrl && (
            <Image source={{ uri: item.imageUrl }} style={styles.messageImage} contentFit="cover" />
          )}
          <ThemedText style={[styles.messageText, isOwn && styles.messageTextOwn]}>
            {item.content}
          </ThemedText>
          <ThemedText
            style={[
              styles.messageTime,
              { color: isOwn ? "rgba(255,255,255,0.7)" : colors.textSecondary },
            ]}
          >
            {formatTime(item.createdAt)}
          </ThemedText>
        </View>
      </View>
    );
  };

  if (isLoading) {
    return (
      <ThemedView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.tint} />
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
        <Pressable
          style={styles.headerProfile}
          onPress={() => currentConversation?.otherUser && router.push(`/user/${currentConversation.otherUser.id}` as any)}
        >
          <View style={[styles.headerAvatar, { backgroundColor: colors.elevated }]}>
            {currentConversation?.otherUser?.avatarUrl ? (
              <Image source={{ uri: currentConversation.otherUser.avatarUrl }} style={styles.headerAvatarImage} />
            ) : (
              <IconSymbol name="person.fill" size={16} color={colors.textSecondary} />
            )}
          </View>
          <ThemedText type="defaultSemiBold">
            {currentConversation?.otherUser?.name || "ユーザー"}
          </ThemedText>
        </Pressable>
        <View style={styles.headerButton} />
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.content}
        keyboardVerticalOffset={0}
      >
        <FlatList
          ref={flatListRef}
          data={[...(messages || [])].reverse() as MessageItem[]}
          keyExtractor={(item) => item.id.toString()}
          renderItem={renderMessage}
          contentContainerStyle={styles.messagesContent}
          showsVerticalScrollIndicator={false}
          inverted={false}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <IconSymbol name="message.fill" size={48} color={colors.textDisabled} />
              <ThemedText style={{ color: colors.textSecondary }}>
                メッセージを送信してみましょう
              </ThemedText>
            </View>
          }
        />

        <View style={[styles.inputContainer, { backgroundColor: colors.card, paddingBottom: Math.max(insets.bottom, Spacing.sm) }]}>
          <TextInput
            style={[styles.textInput, { backgroundColor: colors.elevated, color: colors.text }]}
            placeholder="メッセージを入力..."
            placeholderTextColor={colors.textDisabled}
            value={messageText}
            onChangeText={setMessageText}
            multiline
          />
          <Pressable
            onPress={handleSend}
            disabled={!messageText.trim() || sendMutation.isPending}
            style={[
              styles.sendButton,
              { backgroundColor: colors.tint },
              (!messageText.trim() || sendMutation.isPending) && styles.sendButtonDisabled,
            ]}
          >
            {sendMutation.isPending ? (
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
  headerProfile: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  headerAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  headerAvatarImage: {
    width: 32,
    height: 32,
  },
  loadingContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  content: {
    flex: 1,
  },
  messagesContent: {
    padding: Spacing.md,
    gap: Spacing.sm,
    flexGrow: 1,
    justifyContent: "flex-end",
  },
  messageRow: {
    flexDirection: "row",
    justifyContent: "flex-start",
  },
  messageRowOwn: {
    justifyContent: "flex-end",
  },
  messageBubble: {
    maxWidth: "80%",
    padding: Spacing.sm,
    borderRadius: Radius.card,
  },
  messageBubbleOwn: {
    borderBottomRightRadius: 4,
  },
  messageBubbleOther: {
    borderBottomLeftRadius: 4,
  },
  messageImage: {
    width: 200,
    height: 200,
    borderRadius: Radius.button,
    marginBottom: Spacing.xs,
  },
  messageText: {
    fontSize: 16,
    lineHeight: 22,
  },
  messageTextOwn: {
    color: "#FFFFFF",
  },
  messageTime: {
    fontSize: 11,
    lineHeight: 14,
    marginTop: 4,
    alignSelf: "flex-end",
  },
  emptyContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.sm,
    paddingVertical: 100,
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "flex-end",
    padding: Spacing.sm,
    gap: Spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "#E5E5E5",
  },
  textInput: {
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
