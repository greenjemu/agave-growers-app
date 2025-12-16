import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import React, { useState, useEffect } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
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
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as AuthLib from "@/lib/auth";

const POPULAR_VARIETIES = [
  "チタノタ",
  "オテロイ",
  "ホリダ",
  "パリー",
  "ポタトルム",
  "ビクトリアレジーナ",
  "笹の雪",
  "吉祥冠",
  "その他",
];

export default function CreatePostScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? "light"];
  const { isAuthenticated } = useAuth();

  const [imageUri, setImageUri] = useState<string | null>(null);
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [variety, setVariety] = useState("");
  const [description, setDescription] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [needsAdvice, setNeedsAdvice] = useState(false);

  // デモモード判定
  useEffect(() => {
    const checkDemoMode = async () => {
      const demoMode = await AsyncStorage.getItem("is_demo_mode");
      setIsDemoMode(demoMode === "true");
    };
    checkDemoMode();
  }, []);

  const createMutation = trpc.posts.create.useMutation({
    onSuccess: () => {
      router.back();
    },
    onError: (error) => {
      Alert.alert("エラー", error.message);
    },
  });

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      Alert.alert("権限が必要です", "写真へのアクセス権限を許可してください");
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
      base64: true,
    });

    if (!result.canceled && result.assets[0]) {
      setImageUri(result.assets[0].uri);
      setImageBase64(result.assets[0].base64 || null);
    }
  };

  const takePhoto = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== "granted") {
      Alert.alert("権限が必要です", "カメラへのアクセス権限を許可してください");
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
      base64: true,
    });

    if (!result.canceled && result.assets[0]) {
      setImageUri(result.assets[0].uri);
      setImageBase64(result.assets[0].base64 || null);
    }
  };

  const handleSubmit = async () => {
    console.log("[CreatePost] handleSubmit called, isDemoMode:", isDemoMode);
    if (!imageBase64) {
      Alert.alert("画像を選択してください");
      return;
    }

    setIsSubmitting(true);
    try {
      if (isDemoMode) {
        // デモモード時の投稿処理
        const user = await AuthLib.getUserInfo();
        if (!user) {
          Alert.alert("エラー", "ユーザー情報が見つかりません");
          return;
        }

        // デモ投稿をローカルストレージに保存
        const demoPost = {
          id: Date.now(),
          userId: user.id,
          imageUrl: imageUri || "",
          imageBase64,
          variety: variety || null,
          description: description || null,
          likesCount: 0,
          commentsCount: 0,
          needsAdvice: needsAdvice ? 1 : 0,
          sellerAdvice: null,
          sellerAdviceAt: null,
          createdAt: new Date().toISOString(),
          user: {
            id: user.id,
            name: user.name || "デモユーザー",
            avatarUrl: null,
          },
          isLiked: false,
        };

        // ローカルストレージに保存
        const demoPosts = await AsyncStorage.getItem("demo_posts");
        const posts = demoPosts ? JSON.parse(demoPosts) : [];
        posts.unshift(demoPost);
        await AsyncStorage.setItem("demo_posts", JSON.stringify(posts));

        Alert.alert("成功", "デモ投稿が作成されました");
        router.back();
      } else {
        // 通常の投稿処理
        await createMutation.mutateAsync({
          imageBase64,
          variety: variety || undefined,
          description: description || undefined,
          needsAdvice: needsAdvice ? 1 : 0,
        });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <ThemedView style={styles.container}>
      <View style={[styles.header, { paddingTop: Math.max(insets.top, Spacing.md), backgroundColor: colors.card }]}>
        <Pressable onPress={() => router.back()} style={styles.headerButton}>
          <IconSymbol name="xmark" size={24} color={colors.text} />
        </Pressable>
        <ThemedText type="defaultSemiBold" style={styles.headerTitle}>新規投稿</ThemedText>
        <Pressable
          onPress={handleSubmit}
          disabled={!imageBase64 || isSubmitting}
          style={[
            styles.submitButton,
            { backgroundColor: colors.tint },
            (!imageBase64 || isSubmitting) && styles.submitButtonDisabled,
          ]}
        >
          {isSubmitting ? (
            <ActivityIndicator color="#FFFFFF" size="small" />
          ) : (
            <ThemedText style={styles.submitButtonText}>投稿</ThemedText>
          )}
        </Pressable>
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.content}
      >
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          {imageUri ? (
            <Pressable onPress={pickImage} style={styles.imageContainer}>
              <Image source={{ uri: imageUri }} style={styles.selectedImage} contentFit="cover" />
              <View style={[styles.changeImageOverlay, { backgroundColor: "rgba(0,0,0,0.5)" }]}>
                <ThemedText style={styles.changeImageText}>タップして変更</ThemedText>
              </View>
            </Pressable>
          ) : (
            <View style={styles.imagePickerContainer}>
              <Pressable
                style={[styles.imagePickerButton, { backgroundColor: colors.elevated }]}
                onPress={pickImage}
              >
                <IconSymbol name="photo.fill" size={32} color={colors.tint} />
                <ThemedText style={[styles.imagePickerText, { color: colors.tint }]}>
                  ギャラリーから選択
                </ThemedText>
              </Pressable>
              <Pressable
                style={[styles.imagePickerButton, { backgroundColor: colors.elevated }]}
                onPress={takePhoto}
              >
                <IconSymbol name="camera.fill" size={32} color={colors.tint} />
                <ThemedText style={[styles.imagePickerText, { color: colors.tint }]}>
                  写真を撮る
                </ThemedText>
              </Pressable>
            </View>
          )}

          <View style={styles.formSection}>
            <ThemedText type="subtitle" style={styles.sectionTitle}>品種</ThemedText>
            <View style={styles.varietyChips}>
              {POPULAR_VARIETIES.map((v) => (
                <Pressable
                  key={v}
                  style={[
                    styles.varietyChip,
                    { backgroundColor: variety === v ? colors.tint : colors.elevated },
                  ]}
                  onPress={() => setVariety(variety === v ? "" : v)}
                >
                  <ThemedText
                    style={[
                      styles.varietyChipText,
                      { color: variety === v ? "#FFFFFF" : colors.text },
                    ]}
                  >
                    {v}
                  </ThemedText>
                </Pressable>
              ))}
            </View>
            <TextInput
              style={[styles.varietyInput, { backgroundColor: colors.elevated, color: colors.text }]}
              placeholder="または品種名を入力..."
              placeholderTextColor={colors.textDisabled}
              value={variety}
              onChangeText={setVariety}
            />
          </View>

          <View style={styles.formSection}>
            <ThemedText type="subtitle" style={styles.sectionTitle}>説明</ThemedText>
            <TextInput
              style={[styles.descriptionInput, { backgroundColor: colors.elevated, color: colors.text }]}
              placeholder="この株について教えてください..."
              placeholderTextColor={colors.textDisabled}
              value={description}
              onChangeText={setDescription}
              multiline
              numberOfLines={4}
              textAlignVertical="top"
            />
          </View>

          <View style={[styles.formSection, { flexDirection: "row", alignItems: "center", justifyContent: "space-between" }]}>
            <ThemedText type="subtitle" style={styles.sectionTitle}>育成アドバイスが必要ですか？</ThemedText>
            <Pressable
              style={[styles.checkboxContainer, { backgroundColor: needsAdvice ? colors.tint : colors.elevated }]}
              onPress={() => setNeedsAdvice(!needsAdvice)}
            >
              {needsAdvice && <IconSymbol name="checkmark" size={20} color="#FFFFFF" />}
            </Pressable>
          </View>
        </ScrollView>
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
    paddingHorizontal: Spacing.md,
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
  headerTitle: {
    fontSize: 18,
    lineHeight: 24,
  },
  submitButton: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.button,
    minWidth: 60,
    alignItems: "center",
  },
  submitButtonDisabled: {
    opacity: 0.5,
  },
  submitButtonText: {
    color: "#FFFFFF",
    fontSize: 14,
    lineHeight: 20,
    fontWeight: "600",
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    padding: Spacing.md,
    gap: Spacing.lg,
  },
  imageContainer: {
    width: "100%",
    aspectRatio: 1,
    borderRadius: Radius.card,
    overflow: "hidden",
    position: "relative",
  },
  selectedImage: {
    width: "100%",
    height: "100%",
  },
  changeImageOverlay: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    padding: Spacing.sm,
    alignItems: "center",
  },
  changeImageText: {
    color: "#FFFFFF",
    fontSize: 14,
    lineHeight: 20,
  },
  imagePickerContainer: {
    flexDirection: "row",
    gap: Spacing.md,
  },
  imagePickerButton: {
    flex: 1,
    aspectRatio: 1,
    borderRadius: Radius.card,
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.sm,
  },
  imagePickerText: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: "500",
  },
  formSection: {
    gap: Spacing.sm,
  },
  sectionTitle: {
    marginBottom: Spacing.xs,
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
  varietyInput: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.button,
    fontSize: 16,
    lineHeight: 22,
  },
  descriptionInput: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.button,
    fontSize: 16,
    lineHeight: 22,
    minHeight: 120,
  },
  checkboxContainer: {
    width: 44,
    height: 44,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
});
