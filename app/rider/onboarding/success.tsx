import Button from "@/components/ui/button";
import Container from "@/components/ui/container";
import { VehicleSide } from "@/components/vehicles/vehicle-art";
import { palette } from "@/constants/theme";
import { artForVehicleType } from "@/lib/vehicles";
import { useRiderOnboarding } from "@/store/use-rider-onboarding";
import { useUserType } from "@/store/use-user-type";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import React, { useEffect } from "react";
import { Text, View } from "react-native";
import Animated, { FadeInDown, ZoomIn } from "react-native-reanimated";

export default function SuccessScreen() {
  const router = useRouter();
  const { data, resetData } = useRiderOnboarding();
  const { setUserType, setIntendedRole } = useUserType();
  const art = artForVehicleType(data.vehicleType);

  useEffect(() => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  }, []);

  const finish = () => {
    setUserType("rider");
    setIntendedRole(null);
    resetData();
    router.replace("/(drawer)");
  };

  return (
    <Container footer={<Button title="Start driving" iconRight="arrow-forward" onPress={finish} />}>
      <View className="flex-1 items-center justify-center">
        <Animated.View
          entering={ZoomIn.springify()}
          style={{ backgroundColor: palette.brandSoft }}
          className="mb-8 h-44 w-44 items-center justify-center rounded-full"
        >
          <View style={{ width: 132, height: 76 }}>
            <VehicleSide art={art} />
          </View>
        </Animated.View>
        <Animated.Text entering={FadeInDown.delay(150)} className="text-center font-heading-extrabold text-[28px] text-ink">
          You’re approved!
        </Animated.Text>
        <Animated.View entering={FadeInDown.delay(250)}>
          <Text className="mt-2 px-6 text-center font-body text-[15px] leading-[22px] text-muted">
            Go online from the home screen to start receiving ride and delivery requests near you.
          </Text>
        </Animated.View>
      </View>
    </Container>
  );
}
