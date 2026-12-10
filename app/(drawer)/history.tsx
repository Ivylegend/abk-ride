import { EmptyState, StatusPill } from "@/components/ui/primitives";
import ScreenHeader from "@/components/ui/screen-header";
import { VehicleSide } from "@/components/vehicles/vehicle-art";
import { palette } from "@/constants/theme";
import { useAdaptiveLayout } from "@/hooks/use-adaptive-layout";
import { getMyOrders, isActiveStatus, OrderRead } from "@/lib/actions/orders.actions";
import { orderAmount, orderArt, serviceOf, STATUS_LABEL, statusTone } from "@/lib/order-helpers";
import { useUserType } from "@/store/use-user-type";
import { formatDateHeader, formatNaira, formatTime } from "@/utils/formatting";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import React, { useMemo, useState } from "react";
import { ActivityIndicator, Pressable, RefreshControl, SectionList, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

type Tab = "active" | "past";

export default function ActivityScreen() {
  const router = useRouter();
  const isRider = useUserType((s) => s.userType === "rider");
  const { contentMaxWidth } = useAdaptiveLayout();
  const [tab, setTab] = useState<Tab>("active");
  const [service, setService] = useState<"all" | "ride" | "courier">("all");

  const { data: orders = [], isLoading, refetch, isRefetching } = useQuery({
    queryKey: ["orders", "history"],
    queryFn: () => getMyOrders(1, 100),
  });

  const filtered = useMemo(
    () =>
      orders
        .filter((o) => (tab === "active" ? isActiveStatus(o.status) : !isActiveStatus(o.status)))
        .filter((o) => service === "all" || serviceOf(o) === service)
        .sort((a, b) => +new Date(b.created_at) - +new Date(a.created_at)),
    [orders, tab, service],
  );

  const sections = useMemo(() => {
    const map = new Map<string, OrderRead[]>();
    filtered.forEach((o) => {
      const key = formatDateHeader(new Date(o.created_at));
      map.set(key, [...(map.get(key) ?? []), o]);
    });
    return [...map.entries()].map(([title, data]) => ({ title, data }));
  }, [filtered]);

  // Rider summary for this month.
  const month = useMemo(() => {
    const now = new Date();
    const done = orders.filter((o) => {
      const d = new Date(o.delivered_at || o.created_at);
      return o.status === "delivered" && d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    });
    return { count: done.length, total: done.reduce((s, o) => s + orderAmount(o), 0) };
  }, [orders]);

  return (
    <SafeAreaView edges={["top"]} className="flex-1 bg-canvas">
      <View style={{ maxWidth: contentMaxWidth, width: "100%", alignSelf: "center" }} className="flex-1">
        <ScreenHeader leading="menu" title={isRider ? "Trips & earnings" : "Activity"} large />

        {isRider && (
          <View className="mx-5 mb-4 rounded-[22px] bg-ink p-5">
            <Text className="font-body text-xs uppercase tracking-wider text-white/60">This month</Text>
            <Text className="mt-1 font-heading-extrabold text-[30px] text-white">{formatNaira(month.total)}</Text>
            <Text className="mt-0.5 font-body text-sm text-white/70">{month.count} completed jobs</Text>
          </View>
        )}

        <View className="mx-5 flex-row rounded-2xl bg-line/60 p-1">
          {(["active", "past"] as Tab[]).map((t) => (
            <Pressable
              key={t}
              onPress={() => setTab(t)}
              className={`flex-1 items-center rounded-xl py-2.5 ${tab === t ? "bg-surface" : ""}`}
            >
              <Text className={`font-body-bold text-sm ${tab === t ? "text-ink" : "text-muted"}`}>
                {t === "active" ? "Ongoing" : "Past"}
              </Text>
            </Pressable>
          ))}
        </View>
        <View className="mx-5 mt-3 flex-row">
          {(["all", "ride", "courier"] as const).map((s) => (
            <Pressable
              key={s}
              onPress={() => setService(s)}
              style={{ borderColor: service === s ? palette.ink : palette.line }}
              className={`mr-2 rounded-full border px-3.5 py-1.5 ${service === s ? "bg-ink" : "bg-surface"}`}
            >
              <Text className={`font-body-semibold text-[13px] ${service === s ? "text-white" : "text-ink"}`}>
                {s === "all" ? "All" : s === "ride" ? "Rides" : "Deliveries"}
              </Text>
            </Pressable>
          ))}
        </View>

        {isLoading ? (
          <ActivityIndicator className="mt-16" color={palette.brand} />
        ) : (
          <SectionList
            sections={sections}
            keyExtractor={(o) => o.id}
            contentContainerStyle={{ padding: 20, paddingBottom: 40, flexGrow: 1 }}
            refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => void refetch()} tintColor={palette.brand} />}
            stickySectionHeadersEnabled={false}
            renderSectionHeader={({ section }) => (
              <Text className="mb-2 mt-3 font-body-bold text-xs uppercase tracking-wider text-muted">{section.title}</Text>
            )}
            ListEmptyComponent={
              <EmptyState
                icon={tab === "active" ? "navigate-outline" : "time-outline"}
                title={tab === "active" ? "Nothing in progress" : "No trips yet"}
                message={
                  tab === "active"
                    ? isRider
                      ? "Go online from the home screen to start receiving requests."
                      : "Book a ride or send a package and it'll show up here."
                    : "Your completed and cancelled trips will appear here."
                }
              />
            }
            renderItem={({ item }) => <OrderRow order={item} onPress={() => router.push(`/history/${item.id}`)} />}
          />
        )}
      </View>
    </SafeAreaView>
  );
}

function OrderRow({ order, onPress }: { order: OrderRead; onPress: () => void }) {
  const amount = orderAmount(order);
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => ({ opacity: pressed ? 0.75 : 1 })}
      className="mb-2.5 flex-row items-center rounded-[20px] border border-line bg-surface p-3.5"
    >
      <View className="mr-3 h-12 w-[68px] items-center justify-center rounded-[14px] bg-canvas px-1">
        <VehicleSide art={orderArt(order)} />
      </View>
      <View className="flex-1">
        <Text className="font-heading-bold text-[15px] text-ink" numberOfLines={1}>
          {order.dropoff_address.split(",")[0]}
        </Text>
        <Text className="mt-0.5 font-body text-xs text-muted" numberOfLines={1}>
          {serviceOf(order) === "courier" ? "Delivery" : "Ride"} · {formatTime(order.created_at)}
        </Text>
        <View className="mt-1.5">
          <StatusPill label={STATUS_LABEL[order.status]?.toUpperCase() ?? order.status} tone={statusTone(order.status)} />
        </View>
      </View>
      {amount > 0 && <Text className="ml-2 font-heading-extrabold text-[15px] text-ink">{formatNaira(amount)}</Text>}
    </Pressable>
  );
}
