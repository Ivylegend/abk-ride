import Container from "@/components/ui/container";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useEffect } from "react";
import { Text, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import Svg, { Circle } from "react-native-svg";

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

export default function ReviewingScreen() {
  const router = useRouter();
  const rotation = useSharedValue(0);

  useEffect(() => {
    rotation.value = withRepeat(
      withTiming(1, { duration: 2000, easing: Easing.linear }),
      -1,
      false,
    );

    // Mock transition to success after 3 seconds for demo purposes
    const timer = setTimeout(() => {
      router.push("/rider/onboarding/success");
    }, 4000);

    return () => clearTimeout(timer);
  }, []);

  const animatedCircleProps = useAnimatedProps(() => {
    return {
      strokeDashoffset: 280,
    };
  });

  const animatedStyle = useAnimatedStyle(() => {
    return {
      transform: [{ rotate: `${rotation.value * 360}deg` }],
    };
  });

  return (
    <Container contentContainerClassName="flex-1 items-center justify-center bg-white px-10">
      <View className="items-center justify-center mb-12 relative">
        <Animated.View style={animatedStyle}>
          <Svg height="260" width="260" viewBox="0 0 100 100">
            <Circle
              cx="50"
              cy="50"
              r="45"
              stroke="#F3F4F6"
              strokeWidth="4"
              fill="none"
            />
            <AnimatedCircle
              cx="50"
              cy="50"
              r="45"
              stroke="#3DC75A"
              strokeWidth="4"
              strokeDasharray="280"
              strokeDashoffset="75"
              strokeLinecap="round"
              fill="none"
            />
          </Svg>
        </Animated.View>
        <View className="absolute items-center justify-center">
          <Ionicons name="bicycle" size={60} color="#3DC75A" />
        </View>
      </View>

      <Text
        className="text-2xl font-heading-bold text-gray-900 mb-4 text-center"
        style={{ fontFamily: "NunitoSans_700Bold" }}
      >
        Hang on!
      </Text>

      <Text className="text-gray-500 text-center font-body text-base leading-6">
        We are reviewing your information{"\n"}Might take up to 20 - 30mins
      </Text>
    </Container>
  );
}
