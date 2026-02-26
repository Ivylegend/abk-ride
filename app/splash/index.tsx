import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { useEffect } from "react";
import { View } from "react-native";

export default function SplashScreen() {
  const router = useRouter();

  useEffect(() => {
    const timer = setTimeout(() => {
      router.replace("/(auth)/register");
    }, 2000);

    return () => clearTimeout(timer);
  }, [router]);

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
