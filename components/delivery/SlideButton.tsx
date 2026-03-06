import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { Dimensions, StyleSheet, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";

interface SlideButtonProps {
  onComplete: () => void;
  title: string;
  width?: number;
}

const BUTTON_HEIGHT = 64;
const SLIDE_THRESHOLD = 0.8;

const SlideButton = ({
  onComplete,
  title,
  width: customWidth,
}: SlideButtonProps) => {
  const width = customWidth || Dimensions.get("window").width - 64;
  const translateX = useSharedValue(0);
  const context = useSharedValue(0);

  const maxTranslate = width - BUTTON_HEIGHT - 8;

  const gesture = Gesture.Pan()
    .onStart(() => {
      context.value = translateX.value;
    })
    .onUpdate((event) => {
      let nextX = context.value + event.translationX;
      if (nextX < 0) nextX = 0;
      if (nextX > maxTranslate) nextX = maxTranslate;
      translateX.value = nextX;
    })
    .onEnd(() => {
      if (translateX.value > maxTranslate * SLIDE_THRESHOLD) {
        translateX.value = withSpring(maxTranslate);
        runOnJS(onComplete)();
      } else {
        translateX.value = withSpring(0);
      }
    });

  const animatedButtonStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
  }));

  const animatedTextStyle = useAnimatedStyle(() => ({
    opacity: 1 - translateX.value / maxTranslate,
  }));

  return (
    <View style={[styles.container, { width }]} className="bg-[#FFE5E5]">
      <Animated.Text
        style={animatedTextStyle}
        className="text-black font-heading-bold text-center absolute w-full"
      >
        {title}
      </Animated.Text>

      <GestureDetector gesture={gesture}>
        <Animated.View
          style={[styles.slider, animatedButtonStyle]}
          className="bg-primary items-center justify-center shadow-sm"
        >
          <Ionicons name="arrow-forward" size={28} color="white" />
        </Animated.View>
      </GestureDetector>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    height: BUTTON_HEIGHT,
    borderRadius: 20,
    justifyContent: "center",
    paddingHorizontal: 4,
    position: "relative",
    overflow: "hidden",
  },
  slider: {
    width: BUTTON_HEIGHT - 8,
    height: BUTTON_HEIGHT - 8,
    borderRadius: 16,
  },
});

export default SlideButton;
