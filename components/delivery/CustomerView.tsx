import {
  OrderBid,
  OrderRead,
  PaymentMethod,
  PreviewDeliveryPriceResponse,
} from "@/lib/actions/orders.actions";
import { RiderRead } from "@/lib/actions/riders.actions";
import { ServiceType } from "@/store/use-delivery-store";
import {
  Ionicons,
  MaterialCommunityIcons,
  MaterialIcons,
} from "@expo/vector-icons";
import { Image } from "expo-image";
import React from "react";
import {
  ActivityIndicator,
  Linking,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import Button from "../ui/button";

type VehicleOptionId = "bike" | "keke" | "car" | "luxury" | "courier_bike";

interface CustomerViewProps {
  serviceType: ServiceType;
  setServiceType: (serviceType: ServiceType) => void;
  currentStep: string;
  pickup: string;
  dropoff: string;
  phone: string;
  setPhone: (val: string) => void;
  email: string;
  setEmail: (val: string) => void;
  orderBids: OrderBid[];
  currentOrder: OrderRead | null;
  deliveryPreview: PreviewDeliveryPriceResponse | null;
  isLoading: boolean;
  isKeyboardVisible: boolean;
  activeRiderLocation: RiderRead | null;
  selectedVehicleType: string | null;
  setSelectedVehicleType: (value: string | null) => void;
  selectedPaymentMethod: PaymentMethod | null;
  setSelectedPaymentMethod: (method: PaymentMethod | null) => void;
  onExpand: (field: "pickup" | "dropoff") => void;
  onStartSearching: () => void;
  onCancelOrder: () => void;
  onAcceptBid: (id: string) => void | Promise<void>;
  onActivateOrder: (method: PaymentMethod) => void;
  onContinueToPayment: () => void;
  onGoBackFromPayment: () => void;
}

const SERVICE_COPY = {
  ride: {
    title: "Book a ride",
    subtitle: "Set your route, compare average fares, choose how to pay, then wait for bids.",
    pickupLabel: "Pickup point",
    dropoffLabel: "Destination",
    searchLabel: "Looking for riders",
  },
  courier: {
    title: "Send a delivery",
    subtitle:
      "Set pickup and dropoff, add receiver details, choose payment, then wait for courier bids.",
    pickupLabel: "Pickup address",
    dropoffLabel: "Delivery destination",
    searchLabel: "Looking for couriers",
  },
} as const;

const RIDE_OPTIONS: {
  id: VehicleOptionId;
  title: string;
  subtitle: string;
  multiplier: number;
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
}[] = [
  { id: "bike", title: "Bike", subtitle: "Fast solo trips", multiplier: 0.65, icon: "bike-fast" },
  { id: "keke", title: "Keke / Maruwa", subtitle: "Budget urban hops", multiplier: 0.9, icon: "taxi" },
  { id: "car", title: "Car", subtitle: "Balanced comfort", multiplier: 1, icon: "car" },
  { id: "luxury", title: "Luxury", subtitle: "Premium comfort", multiplier: 1.8, icon: "car-sport" },
];

const COURIER_OPTIONS: {
  id: VehicleOptionId;
  title: string;
  subtitle: string;
  multiplier: number;
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
}[] = [
  {
    id: "courier_bike",
    title: "Courier bike",
    subtitle: "Best for documents and light packages",
    multiplier: 1,
    icon: "package-variant-closed",
  },
];

const formatAmount = (value: number) => `N${Math.round(value).toLocaleString()}`;

const toRadians = (degrees: number) => (degrees * Math.PI) / 180;

const distanceKmBetween = (
  lat1?: number | null,
  lng1?: number | null,
  lat2?: number | null,
  lng2?: number | null,
) => {
  if (
    lat1 == null ||
    lng1 == null ||
    lat2 == null ||
    lng2 == null ||
    Number.isNaN(lat1) ||
    Number.isNaN(lng1) ||
    Number.isNaN(lat2) ||
    Number.isNaN(lng2)
  ) {
    return null;
  }

  const earthRadiusKm = 6371;
  const dLat = toRadians(lat2 - lat1);
  const dLng = toRadians(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return earthRadiusKm * c;
};

const getBidDisplayName = (bid: OrderBid) => {
  const rider = bid.rider;
  if (!rider) return "Available rider";
  return `${rider.first_name || "Available"} ${rider.last_name || "partner"}`.trim();
};

const getRiderAccount = (rider?: any) => {
  if (!rider) return null;
  return rider.account || rider;
};

const CustomerView = ({
  serviceType,
  setServiceType,
  currentStep,
  pickup,
  dropoff,
  phone,
  setPhone,
  email,
  setEmail,
  orderBids,
  currentOrder,
  deliveryPreview,
  isLoading,
  isKeyboardVisible,
  activeRiderLocation,
  selectedVehicleType,
  setSelectedVehicleType,
  selectedPaymentMethod,
  setSelectedPaymentMethod,
  onExpand,
  onStartSearching,
  onCancelOrder,
  onAcceptBid,
  onActivateOrder,
  onContinueToPayment,
  onGoBackFromPayment,
}: CustomerViewProps) => {
  const copy = SERVICE_COPY[serviceType];
  const isRide = serviceType === "ride";
  const isLocked = !["INPUT", "READY", "PAYMENT"].includes(currentStep);
  const previewTotal = Number(
    deliveryPreview?.total_amount || deliveryPreview?.delivery_fee || 0,
  );
  const previewDistanceKm = deliveryPreview?.distance_km ?? 0;
  const options = isRide ? RIDE_OPTIONS : COURIER_OPTIONS;
  const receiverDetailsComplete = isRide ? true : Boolean(phone && email);
  const canContinueToPayment = Boolean(
    pickup && dropoff && selectedVehicleType && receiverDetailsComplete,
  );
  const canStartSearch = canContinueToPayment && Boolean(selectedPaymentMethod);

  const vehicleCards = options.map((option) => {
    const fallbackBase = isRide ? 6500 : 4500;
    const averageFare =
      (previewTotal || fallbackBase) * option.multiplier || fallbackBase;
    const isSelected = selectedVehicleType === option.id;

    return (
      <TouchableOpacity
        key={option.id}
        onPress={() => !isLocked && setSelectedVehicleType(option.id)}
        disabled={isLocked}
        className={`mb-3 rounded-[22px] border p-4 ${
          isSelected
            ? "border-primary bg-[#F0FDF4]"
            : "border-[#E5F5E8] bg-white"
        }`}
      >
        <View className="flex-row items-center justify-between">
          <View className="flex-row items-center flex-1">
            <View
              className={`mr-3 rounded-full p-3 ${
                isSelected ? "bg-primary" : "bg-surfaceGreen"
              }`}
            >
              <MaterialCommunityIcons
                name={option.icon}
                size={22}
                color={isSelected ? "white" : "#166534"}
              />
            </View>
            <View className="flex-1">
              <Text className="font-heading-bold text-base text-[#111827]">
                {option.title}
              </Text>
              <Text className="mt-1 font-body text-sm text-[#4B5563]">
                {option.subtitle}
              </Text>
              <Text className="mt-1 font-body-semibold text-xs text-[#15803D]">
                {previewDistanceKm > 0
                  ? `${previewDistanceKm.toFixed(1)} km`
                  : "Distance available after route selection"}
              </Text>
            </View>
          </View>
          <Text className="font-heading-bold text-lg text-[#111827]">
            {formatAmount(averageFare)}
          </Text>
        </View>
      </TouchableOpacity>
    );
  });

  const riderDistanceFromPickup =
    activeRiderLocation && currentOrder
      ? distanceKmBetween(
          activeRiderLocation.current_lat,
          activeRiderLocation.current_lng,
          Number(currentOrder.pickup_lat),
          Number(currentOrder.pickup_lng),
        )
      : null;

  const riderDistanceToDropoff =
    activeRiderLocation && currentOrder
      ? distanceKmBetween(
          activeRiderLocation.current_lat,
          activeRiderLocation.current_lng,
          Number(currentOrder.dropoff_lat),
          Number(currentOrder.dropoff_lng),
        )
      : null;

  const rideEtaMinutes =
    riderDistanceToDropoff != null ? Math.max(2, Math.round(riderDistanceToDropoff * 3.2)) : null;

  const handleCallRider = async () => {
    const riderAccount = getRiderAccount(currentOrder?.rider);
    const phoneNumber = riderAccount?.phone_number;
    if (!phoneNumber) return;
    await Linking.openURL(`tel:${phoneNumber}`);
  };

  return (
    <View>
      <View className="rounded-[28px] bg-surfaceGreen p-4">
        <Text className="font-heading-bold text-[24px] text-[#111827]">
          {currentStep === "SEARCHING" ? copy.searchLabel : copy.title}
        </Text>
        <Text className="mt-2 font-body text-sm leading-5 text-[#4B5563]">
          {copy.subtitle}
        </Text>

        <View className="mt-4 flex-row rounded-[20px] bg-white p-1">
          <TouchableOpacity
            onPress={() => setServiceType("ride")}
            disabled={isLocked}
            className={`mr-2 flex-1 rounded-[16px] px-4 py-3 ${
              isRide ? "bg-primary" : "bg-transparent"
            }`}
          >
            <View className="flex-row items-center justify-center">
              <MaterialCommunityIcons
                name="car"
                size={18}
                color={isRide ? "white" : "#166534"}
              />
              <Text
                className={`ml-2 font-heading-bold ${
                  isRide ? "text-white" : "text-darkGreen"
                }`}
              >
                Ride
              </Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setServiceType("courier")}
            disabled={isLocked}
            className={`flex-1 rounded-[16px] px-4 py-3 ${
              !isRide ? "bg-primary" : "bg-transparent"
            }`}
          >
            <View className="flex-row items-center justify-center">
              <MaterialCommunityIcons
                name="package-variant-closed"
                size={18}
                color={!isRide ? "white" : "#166534"}
              />
              <Text
                className={`ml-2 font-heading-bold ${
                  !isRide ? "text-white" : "text-darkGreen"
                }`}
              >
                Courier
              </Text>
            </View>
          </TouchableOpacity>
        </View>
      </View>

      <View className="mt-4 rounded-[24px] border border-[#E5F5E8] bg-white p-4">
        <Text className="font-heading-bold text-lg text-[#111827]">
          Route
        </Text>

        <View className="mt-4 flex-row">
          <View className="mr-4 items-center pt-3">
            <View className="h-5 w-5 rounded-full bg-primary border-4 border-[#BBF7D0]" />
            <View className="my-1 h-12 w-[2px] rounded-full bg-[#DCFCE7]" />
            <View className="h-5 w-5 rounded-full bg-darkGreen border-4 border-[#D1FAE5]" />
          </View>

          <View className="flex-1">
            <TouchableOpacity
              onPress={() => onExpand("pickup")}
              disabled={isLocked}
              className="mb-4 rounded-[18px] border border-[#DCF3DF] bg-surfaceGreen px-4 py-4"
            >
              <Text className="font-body text-xs uppercase tracking-[2px] text-[#15803D]">
                {copy.pickupLabel}
              </Text>
              <Text
                className={`mt-1 font-heading-semibold text-base ${
                  pickup ? "text-[#111827]" : "text-[#9CA3AF]"
                }`}
              >
                {pickup || copy.pickupLabel}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => onExpand("dropoff")}
              disabled={isLocked}
              className="rounded-[18px] border border-[#DCF3DF] bg-surfaceGreen px-4 py-4"
            >
              <Text className="font-body text-xs uppercase tracking-[2px] text-[#15803D]">
                {copy.dropoffLabel}
              </Text>
              <Text
                className={`mt-1 font-heading-semibold text-base ${
                  dropoff ? "text-[#111827]" : "text-[#9CA3AF]"
                }`}
              >
                {dropoff || copy.dropoffLabel}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      <View className="mt-4 rounded-[24px] border border-[#E5F5E8] bg-white p-4">
        <Text className="font-heading-bold text-lg text-[#111827]">
          {isRide ? "Choose your ride" : "Choose courier type"}
        </Text>
        <Text className="mt-1 font-body text-sm text-[#4B5563]">
          {isRide
            ? "Average fares are estimated from the route distance."
            : "Delivery estimate is based on the route distance."}
        </Text>

        <View className="mt-4">{vehicleCards}</View>
      </View>

      {!isRide && (
        <View className="mt-4 rounded-[24px] border border-[#E5F5E8] bg-white p-4">
          <Text className="font-heading-bold text-lg text-[#111827]">
            Receiver details
          </Text>
          <Text className="mt-1 font-body text-sm text-[#4B5563]">
            Courier deliveries require the receiver&apos;s contact details.
          </Text>

          <View className="mt-4 flex-row items-center rounded-[18px] border border-[#DCF3DF] bg-surfaceGreen px-4">
            <Ionicons name="call-outline" size={20} color="#166534" />
            <TextInput
              placeholder="Receiver phone number"
              placeholderTextColor="#9CA3AF"
              keyboardType="phone-pad"
              value={phone}
              onChangeText={setPhone}
              editable={!isLocked}
              className="ml-3 h-14 flex-1 font-body text-base text-[#111827]"
            />
          </View>

          <View className="mt-3 flex-row items-center rounded-[18px] border border-[#DCF3DF] bg-surfaceGreen px-4">
            <MaterialIcons name="email" size={20} color="#166534" />
            <TextInput
              placeholder="Receiver email"
              placeholderTextColor="#9CA3AF"
              keyboardType="email-address"
              autoCapitalize="none"
              value={email}
              onChangeText={setEmail}
              editable={!isLocked}
              className="ml-3 h-14 flex-1 font-body text-base text-[#111827]"
            />
          </View>
        </View>
      )}

      {currentStep === "PAYMENT" && (
        <View className="mt-4 rounded-[24px] border border-[#E5F5E8] bg-white p-4">
          <Text className="font-heading-bold text-lg text-[#111827]">
            Choose payment
          </Text>
          <Text className="mt-1 font-body text-sm text-[#4B5563]">
            Pick your preferred payment method before we begin searching.
          </Text>

          {[
            {
              id: "cash_on_delivery" as PaymentMethod,
              title: "Cash",
              subtitle: isRide ? "Pay cash for the ride." : "Pay cash on delivery.",
              icon: "cash-outline" as const,
            },
            {
              id: "paystack" as PaymentMethod,
              title: "In-app payment",
              subtitle: "Continue with Paystack after your bid is accepted.",
              icon: "card-outline" as const,
            },
          ].map((method) => {
            const isSelected = selectedPaymentMethod === method.id;
            return (
              <TouchableOpacity
                key={method.id}
                onPress={() => {
                  setSelectedPaymentMethod(method.id);
                  onActivateOrder(method.id);
                }}
                className={`mt-4 rounded-[18px] border p-4 ${
                  isSelected
                    ? "border-primary bg-[#F0FDF4]"
                    : "border-[#E5F5E8] bg-white"
                }`}
              >
                <View className="flex-row items-center">
                  <View
                    className={`rounded-full p-3 ${
                      isSelected ? "bg-primary" : "bg-surfaceGreen"
                    }`}
                  >
                    <Ionicons
                      name={method.icon}
                      size={20}
                      color={isSelected ? "white" : "#166534"}
                    />
                  </View>
                  <View className="ml-4 flex-1">
                    <Text className="font-heading-bold text-base text-[#111827]">
                      {method.title}
                    </Text>
                    <Text className="mt-1 font-body text-sm text-[#4B5563]">
                      {method.subtitle}
                    </Text>
                  </View>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      )}

      {currentStep === "SEARCHING" && (
        <View className="mt-4 rounded-[24px] border border-[#E5F5E8] bg-white p-4">
          <View className="flex-row items-center justify-between">
            <View className="flex-1 pr-3">
              <Text className="font-heading-bold text-lg text-[#111827]">
                Live bids
              </Text>
              <Text className="mt-1 font-body text-sm text-[#4B5563]">
                {orderBids.length > 0
                  ? "Review nearby riders and choose your preferred bid."
                  : "Waiting for riders to bid on your request."}
              </Text>
            </View>
            <TouchableOpacity
              onPress={onCancelOrder}
              disabled={isLoading}
              className="rounded-full bg-[#FEE2E2] px-4 py-2"
            >
              <Text className="font-body-bold text-sm text-[#B91C1C]">
                Cancel
              </Text>
            </TouchableOpacity>
          </View>

          {orderBids.length === 0 ? (
            <View className="mt-4 flex-row items-center rounded-[18px] bg-surfaceGreen px-4 py-5">
              <ActivityIndicator size="small" color="#16A34A" />
              <Text className="ml-3 flex-1 font-body-medium text-sm text-[#166534]">
                Searching for {isRide ? "riders" : "couriers"} that match your route.
              </Text>
            </View>
          ) : (
            <ScrollView className="mt-4 max-h-72" showsVerticalScrollIndicator={false}>
              {orderBids.map((bid) => (
                <View
                  key={bid.id}
                  className="mb-3 rounded-[20px] border border-[#E5F5E8] bg-surfaceGreen p-4"
                >
                  <View className="flex-row items-center justify-between">
                    <View className="flex-row items-center flex-1 pr-3">
                      <View className="mr-3 h-12 w-12 items-center justify-center rounded-full bg-white">
                        <Ionicons name="person" size={24} color="#9CA3AF" />
                      </View>
                      <View className="flex-1">
                        <Text className="font-heading-bold text-base text-[#111827]">
                          {getBidDisplayName(bid)}
                        </Text>
                        <Text className="mt-1 font-body text-xs text-[#4B5563]">
                          Bid received • choose this rider to stop receiving new bids.
                        </Text>
                      </View>
                    </View>

                    <TouchableOpacity
                      onPress={() => onAcceptBid(bid.id)}
                      disabled={isLoading}
                      className="rounded-[16px] bg-primary px-4 py-3"
                    >
                      <Text className="font-heading-bold text-sm text-white">
                        Select
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ))}
            </ScrollView>
          )}
        </View>
      )}

      {(currentStep === "FOUND" || currentOrder?.status === "accepted" || currentOrder?.status === "picked_up" || currentOrder?.status === "in_transit") && (
        <View className="mt-4 rounded-[24px] border border-[#E5F5E8] bg-white p-4">
          <Text className="font-heading-bold text-lg text-[#111827]">
            Assigned rider
          </Text>

          <View className="mt-4 flex-row items-center">
            <View className="mr-4 h-14 w-14 items-center justify-center overflow-hidden rounded-full bg-surfaceGreen">
              {getRiderAccount(currentOrder?.rider)?.image?.url ? (
                <Image
                  source={getRiderAccount(currentOrder?.rider).image.url}
                  style={{ width: "100%", height: "100%" }}
                />
              ) : (
                <Ionicons name="person" size={28} color="#9CA3AF" />
              )}
            </View>
            <View className="flex-1">
              <Text className="font-heading-bold text-lg text-[#111827]">
                {getRiderAccount(currentOrder?.rider)?.first_name || "Assigned"}{" "}
                {getRiderAccount(currentOrder?.rider)?.last_name || "rider"}
              </Text>
              <Text className="mt-1 font-body text-sm text-[#4B5563]">
                {currentOrder?.status?.replace(/_/g, " ")}
              </Text>
            </View>
            {getRiderAccount(currentOrder?.rider)?.phone_number && (
              <TouchableOpacity
                onPress={handleCallRider}
                className="rounded-full bg-surfaceGreen p-3"
              >
                <Ionicons name="call-outline" size={20} color="#166534" />
              </TouchableOpacity>
            )}
          </View>

          <View className="mt-4 rounded-[18px] bg-surfaceGreen p-4">
            <Text className="font-body text-sm text-[#4B5563]">
              {riderDistanceFromPickup != null
                ? `${riderDistanceFromPickup.toFixed(1)} km from pickup`
                : "Live rider proximity will appear here."}
            </Text>
            {currentOrder?.status === "picked_up" || currentOrder?.status === "in_transit" ? (
              <Text className="mt-2 font-heading-bold text-base text-[#111827]">
                {riderDistanceToDropoff != null
                  ? `${riderDistanceToDropoff.toFixed(1)} km to dropoff${rideEtaMinutes != null ? ` • ~${rideEtaMinutes} mins` : ""}`
                  : "Trip in progress"}
              </Text>
            ) : (
              <Text className="mt-2 font-heading-bold text-base text-[#111827]">
                {isRide
                  ? "The rider will confirm pickup to start the trip."
                  : "The rider will confirm pickup and dropoff codes during delivery."}
              </Text>
            )}
          </View>
        </View>
      )}

      <View className="mt-5">
        {currentStep === "INPUT" || currentStep === "READY" ? (
          <Button
            title="Continue to payment"
            onPress={onContinueToPayment}
            isLoading={isLoading}
            className={`h-16 flex-1 rounded-[22px] ${
              canContinueToPayment ? "bg-primary" : "bg-[#D1D5DB]"
            }`}
            textStyle={{
              fontSize: 16,
              fontFamily: "NunitoSans_700Bold",
              color: canContinueToPayment ? "white" : "#6B7280",
            }}
            disabled={!canContinueToPayment}
          />
        ) : currentStep === "PAYMENT" ? (
          <View>
            <Button
              title="Start searching"
              onPress={onStartSearching}
              isLoading={isLoading}
              className={`h-16 flex-1 rounded-[22px] ${
                canStartSearch ? "bg-primary" : "bg-[#D1D5DB]"
              }`}
              textStyle={{
                fontSize: 16,
                fontFamily: "NunitoSans_700Bold",
                color: canStartSearch ? "white" : "#6B7280",
              }}
              disabled={!canStartSearch}
            />
            <TouchableOpacity onPress={onGoBackFromPayment} className="mt-4 py-2">
              <Text className="text-center font-body-semibold text-[#6B7280]">
                Go back
              </Text>
            </TouchableOpacity>
          </View>
        ) : currentStep === "FOUND" ? (
          <TouchableOpacity
            onPress={onCancelOrder}
            className="h-14 items-center justify-center rounded-[18px] border border-[#D1D5DB] bg-white"
          >
            <Text className="font-heading-bold text-base text-[#111827]">
              Cancel request
            </Text>
          </TouchableOpacity>
        ) : null}
      </View>

      {!isKeyboardVisible && currentStep === "INPUT" && (
        <View className="mt-4 rounded-[22px] bg-[#14532D] p-4">
          <Text className="font-heading-bold text-base text-white">
            Booking flow
          </Text>
          <Text className="mt-1 font-body text-sm leading-5 text-white/80">
            1. Set route. 2. Choose ride type and fare. 3. Choose payment. 4. Wait for bids. 5. Pick your preferred rider.
          </Text>
        </View>
      )}
    </View>
  );
};

export default CustomerView;
