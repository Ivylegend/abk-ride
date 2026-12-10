import { Avatar, Card, ListRow } from "@/components/ui/primitives";
import ScreenHeader from "@/components/ui/screen-header";
import { palette } from "@/constants/theme";
import { useAdaptiveLayout } from "@/hooks/use-adaptive-layout";
import { logout } from "@/lib/actions/auth.actions";
import { getMyRiderProfile, updateMyLocation } from "@/lib/actions/riders.actions";
import { stopBackgroundLocation } from "@/lib/background-location";
import { fullName } from "@/lib/order-helpers";
import { vehicleLabel } from "@/lib/vehicles";
import { queryClient } from "@/providers/QueryProvider";
import { useAuthStore } from "@/store/auth-store";
import { useBookingStore } from "@/store/use-booking-store";
import { useUserType } from "@/store/use-user-type";
import { useQuery } from "@tanstack/react-query";
import Constants from "expo-constants";
import { useRouter } from "expo-router";
import React from "react";
import { Alert, Linking, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function SettingsIndex() {
  const router = useRouter();
  const { contentMaxWidth } = useAdaptiveLayout();
  const { user, clearAuth } = useAuthStore();
  const isRider = useUserType((s) => s.userType === "rider");

  const { data: riderProfile } = useQuery({
    queryKey: ["riderProfile"],
    queryFn: getMyRiderProfile,
    enabled: isRider,
  });

  const handleLogout = () =>
    Alert.alert("Log out?", "You'll need to sign in again to book or drive.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Log out",
        style: "destructive",
        onPress: async () => {
          // Stop sharing location and go offline before the token is cleared.
          await stopBackgroundLocation();
          if (isRider) {
            await updateMyLocation({ is_available: false, current_lat: null, current_lng: null }).catch(() => {});
          }
          try {
            await logout();
          } catch {}
          useBookingStore.getState().reset();
          queryClient.clear();
          await clearAuth();
        },
      },
    ]);

  const handleAccountDeletion = () =>
    Alert.alert(
      "Delete account?",
      "This permanently removes your account and trip history. Contact support to complete the request.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Request deletion",
          style: "destructive",
          onPress: () => router.push("/report"),
        },
      ],
    );

  const name = fullName(user, "ABK user");

  return (
    <SafeAreaView edges={["top"]} className="flex-1 bg-canvas">
      <ScrollView contentContainerStyle={{ paddingBottom: 48 }}>
        <View style={{ maxWidth: contentMaxWidth, width: "100%", alignSelf: "center" }}>
          <ScreenHeader leading="menu" title="Settings" large />
          <View className="px-5">
            <Card className="mb-4 flex-row items-center">
              <Avatar uri={user?.image?.url} name={name} size={56} />
              <View className="ml-3 flex-1">
                <Text className="font-heading-extrabold text-[17px] text-ink">{name}</Text>
                <Text className="mt-0.5 font-body text-[13px] text-muted">{user?.email}</Text>
                {user?.phone_number ? <Text className="font-body text-[13px] text-muted">{user.phone_number}</Text> : null}
              </View>
            </Card>

            <Text className="mb-1 ml-1 mt-2 font-body-bold text-xs uppercase tracking-wider text-muted">Account</Text>
            <Card className="mb-4 py-1">
              <ListRow icon="person-outline" label="Personal information" onPress={() => router.push("/settings/personal-info")} />
              <ListRow icon="lock-closed-outline" label="Change password" onPress={() => router.push("/settings/change-password")} />
            </Card>

            {isRider && (
              <>
                <Text className="mb-1 ml-1 mt-2 font-body-bold text-xs uppercase tracking-wider text-muted">Driving</Text>
                <Card className="mb-4 py-1">
                  <ListRow
                    icon="car-outline"
                    label="Vehicle"
                    description={
                      riderProfile
                        ? [vehicleLabel(riderProfile.vehicle_type), riderProfile.plate_number].filter(Boolean).join(" · ")
                        : undefined
                    }
                    onPress={() => router.push("/rider/onboarding/vehicle-info")}
                  />
                  <ListRow
                    icon="business-outline"
                    label="Payout account"
                    description={riderProfile?.account_number ? `•••• ${riderProfile.account_number.slice(-4)}` : "Not set"}
                    onPress={() => router.push("/settings/bank-info")}
                  />
                  <ListRow
                    icon="shield-checkmark-outline"
                    label="Verification"
                    description={riderProfile ? riderProfile.kyc_status.toUpperCase() : undefined}
                    onPress={() => router.push("/rider/onboarding/reviewing")}
                  />
                </Card>
              </>
            )}

            <Text className="mb-1 ml-1 mt-2 font-body-bold text-xs uppercase tracking-wider text-muted">Support</Text>
            <Card className="mb-4 py-1">
              <ListRow icon="help-buoy-outline" label="Help & report" onPress={() => router.push("/report")} />
              <ListRow icon="location-outline" label="Location & permissions" onPress={() => Linking.openSettings()} />
            </Card>

            <Card className="mb-4 py-1">
              <ListRow icon="log-out-outline" label="Log out" onPress={handleLogout} hideChevron />
              <ListRow icon="trash-outline" label="Delete account" destructive onPress={handleAccountDeletion} hideChevron />
            </Card>
            <Text className="text-center font-body text-xs" style={{ color: palette.subtle }}>
              ABK Ride v{Constants.expoConfig?.version ?? "1.0.0"}
            </Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
