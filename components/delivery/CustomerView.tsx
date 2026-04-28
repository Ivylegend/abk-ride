import {
  OrderBid,
  OrderRead,
  PreviewDeliveryPriceResponse,
} from "@/lib/actions/orders.actions";
import { ServiceType } from "@/store/use-delivery-store";
import { Ionicons, MaterialCommunityIcons, MaterialIcons } from "@expo/vector-icons";
import { Image } from "expo-image";
import * as WebBrowser from "expo-web-browser";
import React from "react";
import { ActivityIndicator, ScrollView, Text, TextInput, TouchableOpacity, View } from "react-native";
import Button from "../ui/button";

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
  onExpand: (field: "pickup" | "dropoff") => void;
  onStartSearching: () => void;
  onCancelOrder: () => void;
  onAcceptBid: (id: string) => void;
  onActivateOrder: (method: "cash_on_delivery" | "paystack") => void;
  onContinueToPayment: () => void;
  onGoBackFromPayment: () => void;
}

const SERVICE_COPY: Record<
  ServiceType,
  {
    title: string;
    subtitle: string;
    pickupLabel: string;
    dropoffLabel: string;
    phoneLabel: string;
    emailLabel: string;
    searchTitle: string;
    eta: string;
    badge: string;
    icon: keyof typeof MaterialCommunityIcons.glyphMap;
  }
> = {
  ride: {
    title: "Book a ride",
    subtitle: "Choose a trip, confirm your route, and get picked up in minutes.",
    pickupLabel: "Pickup point",
    dropoffLabel: "Where to?",
    phoneLabel: "Rider phone number",
    emailLabel: "Trip receipt email",
    searchTitle: "Finding nearby drivers",
    eta: "2-4 min away",
    badge: "Popular",
    icon: "car",
  },
  courier: {
    title: "Send a package",
    subtitle: "Request a fast courier for same-day pickup and doorstep delivery.",
    pickupLabel: "Pickup address",
    dropoffLabel: "Delivery destination",
    phoneLabel: "Receiver phone number",
    emailLabel: "Receiver email address",
    searchTitle: "Finding nearby couriers",
    eta: "Fast dispatch",
    badge: "Express",
    icon: "bike-fast",
  },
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
  onExpand,
  onStartSearching,
  onCancelOrder,
  onAcceptBid,
  onActivateOrder,
  onContinueToPayment,
  onGoBackFromPayment,
}: CustomerViewProps) => {
  const copy = SERVICE_COPY[serviceType];
  const isLocked = currentStep !== "INPUT" && currentStep !== "READY";

  const getRiderAccount = (rider?: any) => {
    if (!rider) return null;
    return rider.account || rider;
  };

  const priceLabel = currentOrder?.delivery_fee
    ? `N${Number(currentOrder.delivery_fee).toLocaleString()}`
    : deliveryPreview
      ? `N${Number(deliveryPreview.delivery_fee).toLocaleString()}`
      : "N12,000";

  const distanceLabel = deliveryPreview
    ? `${deliveryPreview.distance_km.toFixed(1)} km`
    : copy.eta;

  const searchingTitle =
    orderBids.length > 0
      ? `${orderBids.length} ${serviceType === "ride" ? "driver" : "courier"}${orderBids.length > 1 ? "s" : ""} ready`
      : copy.searchTitle;

  return (
    <View>
      <View className="rounded-[28px] bg-surfaceGreen p-4">
        <View className="flex-row rounded-[20px] bg-white p-1">
          <TouchableOpacity
            onPress={() => setServiceType("ride")}
            disabled={isLocked}
            className={`mr-2 flex-1 rounded-[18px] px-4 py-3 ${
              serviceType === "ride" ? "bg-primary" : "bg-transparent"
            }`}
          >
            <View className="flex-row items-center justify-center">
              <MaterialCommunityIcons
                name="car"
                size={18}
                color={serviceType === "ride" ? "white" : "#166534"}
              />
              <Text
                className={`ml-2 font-heading-bold ${
                  serviceType === "ride" ? "text-white" : "text-darkGreen"
                }`}
              >
                Ride
              </Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setServiceType("courier")}
            disabled={isLocked}
            className={`flex-1 rounded-[18px] px-4 py-3 ${
              serviceType === "courier" ? "bg-primary" : "bg-transparent"
            }`}
          >
            <View className="flex-row items-center justify-center">
              <MaterialCommunityIcons
                name="bike-fast"
                size={18}
                color={serviceType === "courier" ? "white" : "#166534"}
              />
              <Text
                className={`ml-2 font-heading-bold ${
                  serviceType === "courier" ? "text-white" : "text-darkGreen"
                }`}
              >
                Courier
              </Text>
            </View>
          </TouchableOpacity>
        </View>

        <View className="mt-4">
          <Text className="font-heading-bold text-[24px] text-[#111827]">
            {currentStep === "SEARCHING"
              ? searchingTitle
              : currentStep === "FOUND" || currentStep === "PAYMENT"
                ? serviceType === "ride"
                  ? "Driver matched"
                  : "Courier matched"
                : copy.title}
          </Text>
          <Text className="mt-1 font-body text-sm leading-5 text-[#4B5563]">
            {currentStep === "FOUND" || currentStep === "PAYMENT"
              ? "Review your assigned partner and complete the next step."
              : copy.subtitle}
          </Text>
        </View>
      </View>

      {(currentStep === "FOUND" || currentStep === "PAYMENT") && (
        <View className="mt-4 rounded-[24px] border border-[#D7EFDC] bg-white p-4">
          <View className="flex-row items-center">
            <View className="mr-4 h-14 w-14 items-center justify-center overflow-hidden rounded-full bg-surfaceGreen">
              {getRiderAccount(currentOrder?.rider)?.image?.url ? (
                <Image
                  source={getRiderAccount(currentOrder?.rider).image.url}
                  style={{ width: "100%", height: "100%" }}
                />
              ) : (
                <Ionicons name="person" size={30} color="#9CA3AF" />
              )}
            </View>
            <View className="flex-1">
              <Text className="font-body text-[11px] uppercase tracking-[2px] text-[#15803D]">
                Assigned partner
              </Text>
              <Text className="mt-1 font-heading-bold text-lg text-[#111827]">
                {getRiderAccount(currentOrder?.rider)?.first_name || "Rider"}{" "}
                {getRiderAccount(currentOrder?.rider)?.last_name || ""}
              </Text>
            </View>
            {currentOrder && (
              <View className="rounded-full bg-mintGreen px-3 py-1">
                <Text className="font-body-bold text-[10px] uppercase tracking-[1.5px] text-[#166534]">
                  {currentOrder.status.replace(/_/g, " ")}
                </Text>
              </View>
            )}
          </View>
        </View>
      )}

      <View className="mt-4 rounded-[24px] border border-[#E5F5E8] bg-white p-4">
        <View className="mb-4 flex-row items-center justify-between">
          <Text className="font-heading-bold text-lg text-[#111827]">
            {currentStep === "SEARCHING" ? "Trip summary" : "Where are you going?"}
          </Text>
          <View className="rounded-full bg-surfaceGreen px-3 py-1">
            <Text className="font-body-bold text-xs text-[#166534]">
              {copy.badge}
            </Text>
          </View>
        </View>

        <View className="flex-row">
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

        <View className="mt-4 rounded-[18px] bg-surfaceGreen p-4">
          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center">
              <MaterialCommunityIcons
                name={serviceType === "ride" ? "steering" : "package-variant-closed"}
                size={20}
                color="#16A34A"
              />
              <Text className="ml-2 font-heading-bold text-base text-[#111827]">
                {serviceType === "ride" ? "Green Ride" : "Express Courier"}
              </Text>
            </View>
            <Text className="font-heading-bold text-lg text-[#111827]">
              {priceLabel}
            </Text>
          </View>
          <Text className="mt-1 font-body text-sm text-[#4B5563]">
            {distanceLabel}
          </Text>
        </View>
      </View>

      {currentStep === "SEARCHING" && (
        <View className="mt-4 rounded-[24px] border border-[#D7EFDC] bg-white p-4">
          <View className="flex-row items-center justify-between">
            <View className="flex-1 pr-3">
              <Text className="font-heading-bold text-lg text-[#111827]">
                {currentStep === "SEARCHING"
                  ? searchingTitle
                  : copy.title}
              </Text>
              <Text className="mt-1 font-body text-sm text-[#4B5563]">
                {orderBids.length > 0
                  ? "Pick the best available match below."
                  : "We’re checking nearby partners now."}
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
            <View className="mt-5 flex-row items-center rounded-[22px] bg-surfaceGreen px-4 py-5">
              <ActivityIndicator size="small" color="#16A34A" />
              <Text className="ml-3 flex-1 font-body-medium text-sm text-[#166534]">
                Matching you with the closest {serviceType === "ride" ? "driver" : "courier"}.
              </Text>
            </View>
          ) : (
            <ScrollView
              className="mt-4 max-h-64"
              showsVerticalScrollIndicator={false}
            >
              {orderBids.map((bid) => {
                const rider = getRiderAccount(bid.rider);
                return (
                  <View
                    key={bid.id}
                    className="mb-3 rounded-[24px] border border-[#E5F5E8] bg-surfaceGreen p-4"
                  >
                    <View className="flex-row items-center justify-between">
                      <View className="flex-row items-center flex-1">
                        <View className="mr-3 h-14 w-14 items-center justify-center overflow-hidden rounded-full bg-white">
                          {rider?.image?.url ? (
                            <Image
                              source={rider.image.url}
                              style={{ width: "100%", height: "100%" }}
                            />
                          ) : (
                            <Ionicons name="person" size={28} color="#9CA3AF" />
                          )}
                        </View>
                        <View className="flex-1">
                          <Text className="font-heading-bold text-base text-[#111827]">
                            {rider?.first_name || "Partner"}{" "}
                            {rider?.last_name || ""}
                          </Text>
                          <Text className="mt-1 font-body text-xs text-[#4B5563]">
                            ★ 4.8 • {serviceType === "ride" ? "Comfort" : "Express"} • 0.5km away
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
                );
              })}
            </ScrollView>
          )}
        </View>
      )}

      <View className="mt-4 rounded-[24px] border border-[#E5F5E8] bg-white p-4">
        <Text className="font-heading-bold text-lg text-[#111827]">
          Contact details
        </Text>
        <Text className="mt-1 font-body text-sm text-[#4B5563]">
          {serviceType === "ride"
            ? "We’ll use these details for trip updates."
            : "We’ll use these details for delivery updates."}
        </Text>

        <View className="mt-4 flex-row items-center rounded-[18px] border border-[#DCF3DF] bg-surfaceGreen px-4">
          <Ionicons name="call-outline" size={20} color="#166534" />
          <TextInput
            placeholder={copy.phoneLabel}
            placeholderTextColor="#9CA3AF"
            keyboardType="phone-pad"
            value={phone}
            onChangeText={setPhone}
            editable={!isLocked}
            className={`ml-3 h-14 flex-1 font-body text-base ${
              isLocked ? "text-[#6B7280]" : "text-[#111827]"
            }`}
          />
        </View>

        <View className="mt-3 flex-row items-center rounded-[18px] border border-[#DCF3DF] bg-surfaceGreen px-4">
          <MaterialIcons name="email" size={20} color="#166534" />
          <TextInput
            placeholder={copy.emailLabel}
            placeholderTextColor="#9CA3AF"
            keyboardType="email-address"
            autoCapitalize="none"
            value={email}
            onChangeText={setEmail}
            editable={!isLocked}
            className={`ml-3 h-14 flex-1 font-body text-base ${
              isLocked ? "text-[#6B7280]" : "text-[#111827]"
            }`}
          />
        </View>
      </View>

      <View className="mt-5">
        {currentStep === "FOUND" ? (
          <View className="flex-row">
            <TouchableOpacity
              onPress={onCancelOrder}
              className="mr-2 h-16 flex-1 items-center justify-center rounded-[22px] border border-[#D1D5DB] bg-white"
            >
              <Text className="font-heading-bold text-base text-[#111827]">
                Cancel
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={onContinueToPayment}
              className="ml-2 h-16 flex-[2] items-center justify-center rounded-[22px] bg-primary"
            >
              <Text className="font-heading-bold text-base text-white">
                Continue to payment
              </Text>
            </TouchableOpacity>
          </View>
        ) : currentStep === "PAYMENT" ? (
          <View>
            <Text className="font-heading-bold text-lg text-[#111827]">
              Choose payment
            </Text>

            <TouchableOpacity
              onPress={() => onActivateOrder("cash_on_delivery")}
              disabled={isLoading}
              className="mt-4 flex-row items-center rounded-[22px] border border-[#DCF3DF] bg-surfaceGreen p-4"
            >
              <View className="rounded-full bg-white p-3">
                <Ionicons name="cash-outline" size={20} color="#16A34A" />
              </View>
              <View className="ml-4 flex-1">
                <Text className="font-heading-bold text-base text-[#111827]">
                  Cash
                </Text>
                <Text className="font-body text-sm text-[#4B5563]">
                  Pay {serviceType === "ride" ? "after the trip starts" : "on delivery"}.
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color="#6B7280" />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => {
                if (currentOrder?.paystack_authorization_url) {
                  WebBrowser.openBrowserAsync(
                    currentOrder.paystack_authorization_url,
                  );
                } else {
                  onActivateOrder("paystack");
                }
              }}
              disabled={isLoading}
              className="mt-3 flex-row items-center rounded-[22px] border border-[#DCF3DF] bg-surfaceGreen p-4"
            >
              <View className="rounded-full bg-white p-3">
                <Ionicons name="card-outline" size={20} color="#16A34A" />
              </View>
              <View className="ml-4 flex-1">
                <Text className="font-heading-bold text-base text-[#111827]">
                  Card / Paystack
                </Text>
                <Text className="font-body text-sm text-[#4B5563]">
                  Pay securely before the request is finalized.
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color="#6B7280" />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={onGoBackFromPayment}
              disabled={isLoading}
              className="mt-5 py-2"
            >
              <Text className="text-center font-body-semibold text-[#6B7280]">
                Go back
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          <Button
            title={
              currentStep === "SEARCHING"
                ? "Searching..."
                : serviceType === "ride"
                  ? "Request ride"
                  : "Find courier"
            }
            onPress={onStartSearching}
            isLoading={isLoading}
            className={`h-16 flex-1 rounded-[22px] ${
              pickup && dropoff && phone && email ? "bg-primary" : "bg-[#D1D5DB]"
            }`}
            textStyle={{
              fontSize: 16,
              fontFamily: "NunitoSans_700Bold",
              color: pickup && dropoff && phone && email ? "white" : "#6B7280",
            }}
            disabled={
              !pickup ||
              !dropoff ||
              !phone ||
              !email ||
              currentStep === "SEARCHING"
            }
          />
        )}
      </View>

      {!isKeyboardVisible && currentStep === "INPUT" && (
        <View className="mt-4 rounded-[22px] bg-[#14532D] p-4">
          <Text className="font-heading-bold text-base text-white">
            {serviceType === "ride" ? "Quick booking" : "Quick dispatch"}
          </Text>
          <Text className="mt-1 font-body text-sm leading-5 text-white/80">
            {serviceType === "ride"
              ? "Set your route, confirm your fare, and request a nearby driver."
              : "Choose pickup and dropoff, then get matched with an available courier."}
          </Text>
        </View>
      )}
    </View>
  );
};

export default CustomerView;
