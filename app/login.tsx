import * as WebBrowser from "expo-web-browser";
import { useRouter } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ThemedText } from "@/components/themed-text";
import { ThemedView } from "@/components/themed-view";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { Colors, Spacing, Radius } from "@/constants/theme";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { getLoginUrl } from "@/constants/oauth";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as AuthLib from "@/lib/auth";

export default function LoginScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? "light"];
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [isDemoLoading, setIsDemoLoading] = useState(false);

  const handleDemoLogin = async () => {
    try {
      setIsDemoLoading(true);
      // デモユーザーの認証情報をローカルストレージに保存
      const demoUser = {
        id: 999,
        openId: "demo-user",
        name: "デモユーザー",
        email: "demo@agave.local",
        loginMethod: "demo",
        lastSignedIn: new Date(),
      };
      
      // Authモジュールを使用してデモユーザーを保存
      await AuthLib.setUserInfo(demoUser);
      await AsyncStorage.setItem("is_demo_mode", "true");
      
      // ホーム画面に遷移
      router.replace("/(tabs)");
    } catch (error) {
      console.error("[Demo] Login error:", error);
    } finally {
      setIsDemoLoading(false);
    }
  };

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

  return (
    <ThemedView style={styles.container}>
      <View style={[styles.header, { paddingTop: Math.max(insets.top, Spacing.md), backgroundColor: colors.card }]}>
        <Pressable onPress={() => router.back()} style={styles.headerButton}>
          <IconSymbol name="xmark" size={24} color={colors.text} />
        </Pressable>
        <ThemedText type="defaultSemiBold">ログイン</ThemedText>
        <View style={styles.headerButton} />
      </View>

      <View style={styles.content}>
        <View style={[styles.logoContainer, { backgroundColor: colors.tint }]}>
          <IconSymbol name="leaf.fill" size={64} color="#FFFFFF" />
        </View>
        <ThemedText type="title" style={styles.title}>アガベコミュニティ</ThemedText>
        <ThemedText style={[styles.subtitle, { color: colors.textSecondary }]}>
          アガベ愛好家のためのコミュニティアプリ
        </ThemedText>

        <View style={styles.features}>
          <View style={styles.featureItem}>
            <IconSymbol name="camera.fill" size={24} color={colors.tint} />
            <ThemedText style={styles.featureText}>自分のアガベを投稿</ThemedText>
          </View>
          <View style={styles.featureItem}>
            <IconSymbol name="magnifyingglass" size={24} color={colors.tint} />
            <ThemedText style={styles.featureText}>他の人のコレクションを探索</ThemedText>
          </View>
          <View style={styles.featureItem}>
            <IconSymbol name="message.fill" size={24} color={colors.tint} />
            <ThemedText style={styles.featureText}>愛好家同士でメッセージ</ThemedText>
          </View>
        </View>

        <Pressable
          style={[styles.loginButton, { backgroundColor: colors.tint }, isLoggingIn && styles.buttonDisabled]}
          onPress={handleLogin}
          disabled={isLoggingIn}
        >
          {isLoggingIn ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <ThemedText style={styles.loginButtonText}>ログインして始める</ThemedText>
          )}
        </Pressable>

        <Pressable
          style={[styles.demoButton, { borderColor: colors.tint }, isDemoLoading && styles.buttonDisabled]}
          onPress={handleDemoLogin}
          disabled={isDemoLoading}
        >
          {isDemoLoading ? (
            <ActivityIndicator color={colors.tint} />
          ) : (
            <ThemedText style={[styles.demoButtonText, { color: colors.tint }]}>デモで試す</ThemedText>
          )}
        </Pressable>

        <ThemedText style={[styles.termsText, { color: colors.textDisabled }]}>
          ログインすることで、利用規約とプライバシーポリシーに同意したものとみなされます
        </ThemedText>
      </View>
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
  content: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: Spacing.xl,
    gap: Spacing.md,
  },
  logoContainer: {
    width: 120,
    height: 120,
    borderRadius: 30,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.md,
  },
  title: {
    fontSize: 28,
    lineHeight: 36,
    textAlign: "center",
  },
  subtitle: {
    fontSize: 16,
    lineHeight: 22,
    textAlign: "center",
  },
  features: {
    marginTop: Spacing.lg,
    marginBottom: Spacing.lg,
    gap: Spacing.md,
    width: "100%",
  },
  featureItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  featureText: {
    fontSize: 16,
    lineHeight: 22,
  },
  loginButton: {
    width: "100%",
    paddingVertical: Spacing.md,
    borderRadius: Radius.button,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 52,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  loginButtonText: {
    color: "#FFFFFF",
    fontSize: 18,
    lineHeight: 24,
    fontWeight: "600",
  },
  demoButton: {
    width: "100%",
    paddingVertical: Spacing.md,
    borderRadius: Radius.button,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 52,
    borderWidth: 2,
  },
  demoButtonText: {
    fontSize: 18,
    lineHeight: 24,
    fontWeight: "600",
  },
  termsText: {
    fontSize: 12,
    lineHeight: 16,
    textAlign: "center",
    marginTop: Spacing.sm,
  },
});
