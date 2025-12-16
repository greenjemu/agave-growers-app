import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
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
import { trpc } from "@/lib/trpc";

const POPULAR_VARIETIES = [
  "チタノタ",
  "オテロイ",
  "ホリダ",
  "パリー",
  "ポタトルム",
  "ビクトリアレジーナ",
  "笹の雪",
  "吉祥冠",
];

type PostItem = {
  id: number;
  imageUrl: string;
  variety: string | null;
  likesCount: number;
};

export default function ExploreScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? "light"];
  const [searchQuery, setSearchQuery] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const { data: feedPosts, isLoading: feedLoading, refetch: refetchFeed } = trpc.posts.feed.useQuery({ limit: 50 });
  const { data: searchResults, isLoading: searchLoading } = trpc.posts.search.useQuery(
    { variety: searchQuery, limit: 50 },
    { enabled: searchQuery.length > 0 }
  );

  const posts = searchQuery.length > 0 ? searchResults : feedPosts;
  const isLoading = searchQuery.length > 0 ? searchLoading : feedLoading;

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetchFeed();
    setRefreshing(false);
  }, [refetchFeed]);

  const handleVarietyPress = (variety: string) => {
    setSearchQuery(variety);
  };

  const renderGridItem = ({ item }: { item: PostItem }) => (
    <Pressable
      style={[styles.gridItem, { backgroundColor: colors.card }]}
      onPress={() => router.push(`/post/${item.id}` as any)}
    >
      <Image source={{ uri: item.imageUrl }} style={styles.gridImage} contentFit="cover" />
      <View style={styles.gridOverlay}>
        <View style={styles.gridStats}>
          <IconSymbol name="heart.fill" size={14} color="#FFFFFF" />
          <ThemedText style={styles.gridStatText}>{item.likesCount}</ThemedText>
        </View>
      </View>
    </Pressable>
  );

  return (
    <ThemedView style={styles.container}>
      <View style={[styles.header, { paddingTop: Math.max(insets.top, Spacing.md), backgroundColor: colors.card }]}>
        <ThemedText type="title" style={styles.headerTitle}>探索</ThemedText>
        <View style={[styles.searchContainer, { backgroundColor: colors.elevated }]}>
          <IconSymbol name="magnifyingglass" size={20} color={colors.textSecondary} />
          <TextInput
            style={[styles.searchInput, { color: colors.text }]}
            placeholder="品種を検索..."
            placeholderTextColor={colors.textDisabled}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 && (
            <Pressable onPress={() => setSearchQuery("")}>
              <IconSymbol name="xmark.circle.fill" size={20} color={colors.textSecondary} />
            </Pressable>
          )}
        </View>
      </View>

      {!searchQuery && (
        <View style={styles.varietySection}>
          <ThemedText type="subtitle" style={styles.sectionTitle}>人気の品種</ThemedText>
          <View style={styles.varietyChips}>
            {POPULAR_VARIETIES.map((variety) => (
              <Pressable
                key={variety}
                style={[styles.varietyChip, { backgroundColor: colors.elevated }]}
                onPress={() => handleVarietyPress(variety)}
              >
                <ThemedText style={[styles.varietyChipText, { color: colors.tint }]}>{variety}</ThemedText>
              </Pressable>
            ))}
          </View>
        </View>
      )}

      {isLoading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.tint} />
        </View>
      ) : (
        <FlatList
          data={posts as PostItem[] | undefined}
          keyExtractor={(item) => item.id.toString()}
          renderItem={renderGridItem}
          numColumns={3}
          contentContainerStyle={styles.gridContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.tint} />
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <IconSymbol name="magnifyingglass" size={64} color={colors.textDisabled} />
              <ThemedText style={[styles.emptyText, { color: colors.textSecondary }]}>
                {searchQuery ? "検索結果がありません" : "投稿がありません"}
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
    marginBottom: Spacing.sm,
  },
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.button,
    gap: Spacing.sm,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    lineHeight: 22,
  },
  varietySection: {
    padding: Spacing.md,
  },
  sectionTitle: {
    marginBottom: Spacing.sm,
  },
  varietyChips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.sm,
  },
  varietyChip: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 6,
    borderRadius: 20,
  },
  varietyChipText: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: "500",
  },
  loadingContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  gridContent: {
    padding: 2,
  },
  gridItem: {
    flex: 1 / 3,
    aspectRatio: 1,
    margin: 1,
    position: "relative",
  },
  gridImage: {
    width: "100%",
    height: "100%",
  },
  gridOverlay: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    padding: 4,
    backgroundColor: "rgba(0,0,0,0.3)",
  },
  gridStats: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  gridStatText: {
    color: "#FFFFFF",
    fontSize: 12,
    lineHeight: 16,
  },
  emptyContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingTop: 100,
    gap: Spacing.sm,
  },
  emptyText: {
    fontSize: 16,
    lineHeight: 22,
  },
});
