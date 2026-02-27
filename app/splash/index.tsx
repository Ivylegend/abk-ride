import { useAuthStore } from "@/store/auth-store";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { useEffect } from "react";
import { View } from "react-native";

export default function SplashScreen() {
  const router = useRouter();
  const { isLoading, isAuthenticated } = useAuthStore();

  useEffect(() => {
    // Wait until the auth state is fully resolved
    if (isLoading) return;

    // We can add a small artificial delay so the user at least sees the logo
    // or we can redirect instantly since the underlying fetching takes time.
    const timer = setTimeout(() => {
      if (isAuthenticated) {
        router.replace("/(drawer)");
      } else {
        router.replace("/(auth)/login");
      }
    }, 1500);

    return () => clearTimeout(timer);
  }, [isLoading, isAuthenticated, router]);

  return (
    <View className="bg-primary h-full flex items-center justify-center px-6">
      <View className="flex-1 items-center justify-center">
        <Image
          source={require("@/assets/logos/prumpt-logo.png")}
          className="object-cover"
          style={{ width: 250, height: 250 }}
        />
      </View>
    </View>
  );
}
