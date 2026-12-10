import { Avatar, Stars } from "@/components/ui/primitives";
import { VehicleSide } from "@/components/vehicles/vehicle-art";
import { palette } from "@/constants/theme";
import { getMyRiderProfile, isRiderProfileComplete } from "@/lib/actions/riders.actions";
import { fullName } from "@/lib/order-helpers";
import { useAuthStore } from "@/store/auth-store";
import { useUserType } from "@/store/use-user-type";
import { Ionicons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import * as Haptics from "expo-haptics";
import { usePathname, useRouter } from "expo-router";
import type { DrawerContentComponentProps } from "expo-router/drawer";
import React, { useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type Item = { icon: keyof typeof Ionicons.glyphMap; label: string; route: string };

const CUSTOMER_ITEMS: Item[] = [
  { icon: "map-outline", label: "Home", route: "/" },
  { icon: "time-outline", label: "Activity", route: "/history" },
  { icon: "help-buoy-outline", label: "Help & report", route: "/report" },
  { icon: "settings-outline", label: "Settings", route: "/settings" },
];
const RIDER_ITEMS: Item[] = [
  { icon: "speedometer-outline", label: "Drive", route: "/" },
  { icon: "receipt-outline", label: "Trips & earnings", route: "/history" },
  { icon: "car-outline", label: "Vehicle & documents", route: "/rider/onboarding/vehicle-info" },
  { icon: "help-buoy-outline", label: "Help & report", route: "/report" },
  { icon: "settings-outline", label: "Settings", route: "/settings" },
];

const Sidebar = (props: DrawerContentComponentProps) => {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const pathname = usePathname();
  const { user } = useAuthStore();
  const { userType, setUserType } = useUserType();
  const isRider = userType === "rider";
  const [switching, setSwitching] = useState(false);

  const { data: profile, error: profileError } = useQuery({
    queryKey: ["riderProfile"],
    queryFn: getMyRiderProfile,
    retry: false,
    staleTime: 60_000,
  });
  const hasRiderProfile = !!profile && !profileError;

  const go = (route: string) => {
    props.navigation.closeDrawer();
    if (route === "/") router.navigate("/(drawer)");
    else router.push(route as any);
  };

  const switchMode = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    if (isRider) {
      setUserType("customer");
      props.navigation.closeDrawer();
      return;
    }
    setSwitching(true);
    try {
      const p = hasRiderProfile ? profile : await getMyRiderProfile().catch(() => null);
      props.navigation.closeDrawer();
      if (!p) router.push("/rider/onboarding");
      else if (!isRiderProfileComplete(p))
        router.push(p.nin && p.account_number ? "/rider/onboarding/vehicle-info" : "/rider/onboarding/personal-info");
      else setUserType("rider");
    } finally {
      setSwitching(false);
    }
  };

  const items = isRider ? RIDER_ITEMS : CUSTOMER_ITEMS;
  const name = fullName(user, "ABK user");

  return (
    <View style={{ paddingTop: insets.top + 12, paddingBottom: Math.max(insets.bottom, 16) }} className="flex-1 bg-surface">
      {/* Profile */}
      <Pressable onPress={() => go("/settings/personal-info")} className="mx-4 flex-row items-center rounded-[22px] bg-canvas p-3.5">
        <Avatar uri={user?.image?.url} name={name} size={54} />
        <View className="ml-3 flex-1">
          <Text className="font-heading-extrabold text-[17px] text-ink" numberOfLines={1}>{name}</Text>
          {isRider && hasRiderProfile ? (
            <View className="mt-1">
              <Stars value={profile!.avg_rating || 0} size={12} />
            </View>
          ) : (
            <Text className="mt-0.5 font-body text-[13px] text-muted" numberOfLines={1}>{user?.email || "View profile"}</Text>
          )}
        </View>
        <Ionicons name="chevron-forward" size={18} color={palette.subtle} />
      </Pressable>

      <ScrollView className="mt-4 flex-1 px-3">
        {items.map((item) => {
          const active = item.route === "/" ? pathname === "/" : pathname.startsWith(item.route);
          return (
            <Pressable
              key={item.label}
              onPress={() => go(item.route)}
              style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}
              className={`mb-1 flex-row items-center rounded-2xl px-3.5 py-3.5 ${active ? "bg-brand-soft" : ""}`}
            >
              <Ionicons name={item.icon} size={21} color={active ? palette.brandDeep : palette.ink} />
              <Text className={`ml-3.5 font-body-semibold text-[15px] ${active ? "text-brand-deep" : "text-ink"}`}>
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* Mode switch */}
      <Pressable
        onPress={switchMode}
        disabled={switching}
        style={{ backgroundColor: isRider ? palette.canvas : palette.ink }}
        className="mx-4 flex-row items-center overflow-hidden rounded-[22px] p-4"
      >
        <View className="flex-1">
          <Text style={{ color: isRider ? palette.ink : "#fff" }} className="font-heading-extrabold text-[16px]">
            {isRider ? "Switch to riding" : hasRiderProfile ? "Switch to driving" : "Drive & earn"}
          </Text>
          <Text style={{ color: isRider ? palette.muted : "rgba(255,255,255,0.7)" }} className="mt-0.5 font-body text-xs">
            {isRider ? "Book rides and send packages" : hasRiderProfile ? "Go online and take requests" : "Earn with your car, keke or bike"}
          </Text>
        </View>
        {switching ? (
          <ActivityIndicator color={isRider ? palette.ink : "#fff"} />
        ) : (
          <View style={{ width: 64, height: 38 }}>
            <VehicleSide art={isRider ? "car" : "motorcycle"} />
          </View>
        )}
      </Pressable>
      <Text className="mt-3 text-center font-body text-[11px] text-subtle">ABK Ride · v1.0</Text>
    </View>
  );
};

export default Sidebar;
