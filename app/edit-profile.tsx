import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import { useState, useEffect } from "react";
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


export default function EditProfileScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? "light"];
  const { user, refresh } = useAuth();

  const [name, setName] = useState(user?.name || "");
  const [bio, setBio] = useState("");
  const [avatarUri, setAvatarUri] = useState<string | null>(null);
  const [avatarBase64, setAvatarBase64] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isDemoMode, setIsDemoMode] = useState(false);

  // デモモード判定
  useEffect(() => {
    const checkDemoMode = async () => {
      const demoMode = await AsyncStorage.getItem("is_demo_mode");
      setIsDemoMode(demoMode === "true");
    };
    checkDemoMode();
  }, []);

  const updateProfileMutation = trpc.user.updateProfile.useMutation();
  const uploadAvatarMutation = trpc.user.uploadAvatar.useMutation();

  const pickAvatar = async () => {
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
      setAvatarUri(result.assets[0].uri);
      setAvatarBase64(result.assets[0].base64 || null);
    }
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      if (isDemoMode) {
        // デモモード時のプロフィール保存
        const currentUser = await AuthLib.getUserInfo();
        if (!currentUser) {
          Alert.alert("エラー", "ユーザー情報が見つかりません");
          return;
        }

        const updatedUser = {
          ...currentUser,
          name: name || currentUser.name,
        };

        await AuthLib.setUserInfo(updatedUser);
        Alert.alert("成功", "プロフィールが更新されました");
        router.back();
      } else {
        // 通常のプロフィール更新
        // Upload avatar if changed
        if (avatarBase64) {
          await uploadAvatarMutation.mutateAsync({ base64: avatarBase64 });
        }

        // Update profile
        await updateProfileMutation.mutateAsync({
          name: name || undefined,
          bio: bio || undefined,
        });

        await refresh();
        router.back();
      }
    } catch (error: any) {
      Alert.alert("エラー", error.message || "保存に失敗しました");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <ThemedView style={styles.container}>
      <View style={[styles.header, { paddingTop: Math.max(insets.top, Spacing.md), backgroundColor: colors.card }]}>
        <Pressable onPress={() => router.back()} style={styles.headerButton}>
          <IconSymbol name="xmark" size={24} color={colors.text} />
        </Pressable>
        <ThemedText type="defaultSemiBold">プロフィール編集</ThemedText>
        <Pressable
          onPress={handleSave}
          disabled={isSaving}
          style={[styles.saveButton, { backgroundColor: colors.tint }, isSaving && styles.saveButtonDisabled]}
        >
          {isSaving ? (
            <ActivityIndicator color="#FFFFFF" size="small" />
          ) : (
            <ThemedText style={styles.saveButtonText}>保存</ThemedText>
          )}
        </Pressable>
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.content}
      >
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          <Pressable onPress={pickAvatar} style={styles.avatarSection}>
            <View style={[styles.avatarContainer, { backgroundColor: colors.elevated }]}>
              {avatarUri ? (
                <Image source={{ uri: avatarUri }} style={styles.avatarImage} />
              ) : (user as any)?.avatarUrl ? (
                <Image source={{ uri: (user as any).avatarUrl }} style={styles.avatarImage} />
              ) : (
                <IconSymbol name="person.fill" size={48} color={colors.textSecondary} />
              )}
              <View style={[styles.avatarOverlay, { backgroundColor: "rgba(0,0,0,0.5)" }]}>
                <IconSymbol name="camera.fill" size={24} color="#FFFFFF" />
              </View>
            </View>
            <ThemedText style={[styles.changePhotoText, { color: colors.tint }]}>
              写真を変更
            </ThemedText>
          </Pressable>

          <View style={styles.formSection}>
            <ThemedText type="defaultSemiBold" style={styles.label}>名前</ThemedText>
            <TextInput
              style={[styles.input, { backgroundColor: colors.elevated, color: colors.text }]}
              placeholder="名前を入力"
              placeholderTextColor={colors.textDisabled}
              value={name}
              onChangeText={setName}
              maxLength={100}
            />
          </View>

          <View style={styles.formSection}>
            <ThemedText type="defaultSemiBold" style={styles.label}>自己紹介</ThemedText>
            <TextInput
              style={[styles.textArea, { backgroundColor: colors.elevated, color: colors.text }]}
              placeholder="自己紹介を入力"
              placeholderTextColor={colors.textDisabled}
              value={bio}
              onChangeText={setBio}
              multiline
              numberOfLines={4}
              textAlignVertical="top"
              maxLength={500}
            />
            <ThemedText style={[styles.charCount, { color: colors.textDisabled }]}>
              {bio.length}/500
            </ThemedText>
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
  saveButton: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.button,
    minWidth: 60,
    alignItems: "center",
  },
  saveButtonDisabled: {
    opacity: 0.5,
  },
  saveButtonText: {
    color: "#FFFFFF",
    fontSize: 14,
    lineHeight: 20,
    fontWeight: "600",
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    padding: Spacing.lg,
    gap: Spacing.lg,
  },
  avatarSection: {
    alignItems: "center",
    gap: Spacing.sm,
  },
  avatarContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    position: "relative",
  },
  avatarImage: {
    width: 100,
    height: 100,
  },
  avatarOverlay: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
  },
  changePhotoText: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: "500",
  },
  formSection: {
    gap: Spacing.sm,
  },
  label: {
    fontSize: 14,
    lineHeight: 20,
  },
  input: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.button,
    fontSize: 16,
    lineHeight: 22,
  },
  textArea: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.button,
    fontSize: 16,
    lineHeight: 22,
    minHeight: 120,
  },
  charCount: {
    fontSize: 12,
    lineHeight: 16,
    textAlign: "right",
  },
});
