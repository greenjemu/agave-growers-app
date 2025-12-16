import { useRouter } from "expo-router";
import { useState, useEffect } from "react";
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
import * as WebBrowser from "expo-web-browser";
import * as Google from "expo-auth-session/providers/google";

export default function LoginScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? "light"];
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [isDemoLoading, setIsDemoLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);

  const [request, response, promptAsync] = Google.useAuthRequest({
    clientId: process.env.EXPO_PUBLIC_GOOGLE_OAUTH_CLIENT_ID || "",
    redirectUri: "https://auth.expo.io/@greenjemugardendev/agave-growers-app",
  });

  useEffect(() => {
    if (response?.type === "success") {
      const { authentication } = response;
      if (authentication?.accessToken) {
        handleGoogleLogin(authentication.accessToken);
      }
    }
  }, [response]);

  const handleGoogleLogin = async (accessToken: string) => {
    try {
      // Google API から ユーザー情報を取得
      const userInfo = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      const userData = await userInfo.json();

      // ユーザー情報をローカルストレージに保存
      const user = {
        id: Math.floor(Math.random() * 1000000),
        openId: userData.id,
        name: userData.name,
        email: userData.email,
        loginMethod: "google",
        lastSignedIn: new Date(),
      };

      await AuthLib.setUserInfo(user);
      await AsyncStorage.setItem("is_demo_mode", "false");
      await AsyncStorage.setItem("google_access_token", accessToken);

      router.replace("/(tabs)");
    } catch (error) {
      console.error("[Google Auth] Login error:", error);
      alert("ログインに失敗しました");
    } finally {
      setIsGoogleLoading(false);
    }
  };

  const handleDemoLogin = async () => {
    try {
      setIsDemoLoading(true);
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
        <ThemedText type="title" style={styles.title}>Green Jemu Garden</ThemedText>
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
          style={[styles.googleButton, { backgroundColor: "#FFFFFF", borderColor: colors.border }, isGoogleLoading && styles.buttonDisabled]}
          onPress={() => {
            setIsGoogleLoading(true);
            promptAsync();
          }}
          disabled={isGoogleLoading || !request}
        >
          {isGoogleLoading ? (
            <ActivityIndicator color="#000" />
          ) : (
            <ThemedText style={[styles.googleButtonText, { color: "#000" }]}>Google でログイン</ThemedText>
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
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: "#E5E5E5",
  },
  headerButton: {
    width: 40,
    height: 40,
    justifyContent: "center",
    alignItems: "center",
  },
  content: {
    flex: 1,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.lg,
    justifyContent: "center",
  },
  logoContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: Spacing.lg,
    alignSelf: "center",
  },
  title: {
    fontSize: 28,
    fontWeight: "bold",
    textAlign: "center",
    marginBottom: Spacing.sm,
  },
  subtitle: {
    fontSize: 14,
    textAlign: "center",
    marginBottom: Spacing.lg,
  },
  features: {
    marginBottom: Spacing.xl,
    gap: Spacing.md,
  },
  featureItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
  },
  featureText: {
    fontSize: 14,
    flex: 1,
  },
  googleButton: {
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
    borderRadius: Radius.button,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: Spacing.md,
    borderWidth: 1,
    flexDirection: "row",
    gap: Spacing.sm,
  },
  googleButtonText: {
    fontSize: 16,
    fontWeight: "600",
  },
  demoButton: {
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
    borderRadius: Radius.button,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: Spacing.md,
    borderWidth: 2,
  },
  demoButtonText: {
    fontSize: 16,
    fontWeight: "600",
  },
  loginButton: {
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
    borderRadius: Radius.button,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: Spacing.md,
  },
  loginButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "600",
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  termsText: {
    fontSize: 12,
    textAlign: "center",
    marginTop: Spacing.lg,
  },
});
