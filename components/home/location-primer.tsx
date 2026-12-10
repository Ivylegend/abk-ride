import Button from "@/components/ui/button";
import { palette } from "@/constants/theme";
import { Ionicons } from "@expo/vector-icons";
import * as Location from "expo-location";
import React, { useEffect, useState } from "react";
import { Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

/**
 * Explains why we need location before the system prompt appears. Renders
 * children once the user has made a choice (granted or not).
 */
export default function LocationPrimer({
  children,
  isRider,
}: {
  children: React.ReactNode;
  isRider?: boolean;
}) {
  const insets = useSafeAreaInsets();
  const [status, setStatus] = useState<Location.PermissionStatus | null>(null);
  const [asking, setAsking] = useState(false);

  useEffect(() => {
    Location.getForegroundPermissionsAsync()
      .then((p) => setStatus(p.status))
      .catch(() => setStatus(Location.PermissionStatus.DENIED));
  }, []);

  if (status === null) return <View className="flex-1 bg-canvas" />;
  if (status !== Location.PermissionStatus.UNDETERMINED) return <>{children}</>;

  const ask = async () => {
    setAsking(true);
    const res = await Location.requestForegroundPermissionsAsync().catch(() => null);
    setStatus(res?.status ?? Location.PermissionStatus.DENIED);
    setAsking(false);
  };

  return (
    <View style={{ paddingTop: insets.top, paddingBottom: Math.max(insets.bottom, 16) }} className="flex-1 bg-surface px-6">
      <View className="flex-1 items-center justify-center">
        <View className="mb-8 h-40 w-40 items-center justify-center rounded-full bg-brand-soft">
          <View className="h-24 w-24 items-center justify-center rounded-full bg-brand">
            <Ionicons name="location" size={44} color="#fff" />
          </View>
        </View>
        <Text className="text-center font-heading-extrabold text-[26px] text-ink">
          {isRider ? "Share your location to get trips" : "Find rides right where you are"}
        </Text>
        <Text className="mt-2 px-2 text-center font-body text-[15px] leading-[22px] text-muted">
          {isRider
            ? "Customers see your vehicle move on the map while you're online or on a trip. We never share it when you're offline."
            : "We use your location to set your pickup point and show nearby riders. Only shared with your rider during a trip."}
        </Text>
      </View>
      <Button title="Allow location" icon="navigate" onPress={ask} isLoading={asking} />
      <Button
        title="Not now"
        variant="ghost"
        className="mt-1"
        onPress={() => setStatus(Location.PermissionStatus.DENIED)}
      />
      <Text className="mt-1 text-center font-body text-xs" style={{ color: palette.subtle }}>
        You can change this anytime in Settings.
      </Text>
    </View>
  );
}
