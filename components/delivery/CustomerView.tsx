import {
  OrderBid,
  OrderRead,
  PreviewDeliveryPriceResponse,
} from "@/lib/actions/orders.actions";
import { Ionicons, MaterialIcons } from "@expo/vector-icons";
import { Image } from "expo-image";
import * as WebBrowser from "expo-web-browser";
import React from "react";
import {
  ActivityIndicator,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import Button from "../ui/button";

interface CustomerViewProps {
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

const CustomerView = ({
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
  const isLocked = currentStep !== "INPUT" && currentStep !== "READY";

  const getRiderAccount = (rider?: any) => {
    if (!rider) return null;
    return rider.account || rider;
  };
  return (
    <View>
      {/* Title Section */}
      <View className="mb-6">
        {currentStep === "SEARCHING" ? (
          <View>
            <View className="flex-row items-center justify-between">
              <Text className="text-2xl font-heading-bold text-black max-w-[75%]">
                {orderBids.length > 0
                  ? `${orderBids.length} Courier(s) Interested`
                  : "Searching For couriers nearby..."}
              </Text>
              <TouchableOpacity
                onPress={onCancelOrder}
                disabled={isLoading}
                className="py-2 px-4 bg-red-50 rounded-xl"
              >
                <Text className="text-red-600 font-body-bold text-[15px]">
                  Cancel
                </Text>
              </TouchableOpacity>
            </View>
            {orderBids.length === 0 && (
              <View className="mt-4 flex-row items-center">
                <View className="mr-4">
                  <MaterialIcons
                    name="directions-bike"
                    size={44}
                    color="#3DC75A"
                  />
                </View>
                <ActivityIndicator size="small" color="#3DC75A" />
              </View>
            )}

            {orderBids.length > 0 && (
              <ScrollView
                className="mt-4 max-h-60"
                showsVerticalScrollIndicator={false}
              >
                {orderBids.map((bid) => {
                  const rider = getRiderAccount(bid.rider);
                  return (
                    <View
                      key={bid.id}
                      className="bg-gray-50 p-4 rounded-2xl flex-row items-center justify-between mb-3 border border-gray-100"
                    >
                      <View className="flex-row items-center flex-1">
                        <View className="h-12 w-12 rounded-full overflow-hidden mr-3 bg-gray-200 items-center justify-center">
                          {rider?.image?.url ? (
                            <Image
                              source={rider.image.url}
                              style={{ width: "100%", height: "100%" }}
                            />
                          ) : (
                            <Ionicons name="person" size={30} color="#9CA3AF" />
                          )}
                        </View>
                        <View className="flex-1">
                          <Text className="text-base font-heading-bold text-black">
                            {rider?.first_name || "First name"}{" "}
                            {rider?.last_name || "Last name"}
                          </Text>
                          <Text className="text-xs font-body text-gray-500">
                            ★ 4.8 • 0.5km away
                          </Text>
                        </View>
                      </View>
                      <TouchableOpacity
                        onPress={() => onAcceptBid(bid.id)}
                        disabled={isLoading}
                        className="bg-primary px-4 py-2 rounded-xl"
                      >
                        <Text className="text-white font-heading-bold text-sm">
                          Accept
                        </Text>
                      </TouchableOpacity>
                    </View>
                  );
                })}
              </ScrollView>
            )}
          </View>
        ) : currentStep === "FOUND" || currentStep === "PAYMENT" ? (
          <View>
            <Text className="text-2xl font-heading-bold text-black mb-4">
              Courier Found
            </Text>
            <View className="flex-row items-center bg-white p-2 rounded-2xl">
              <View className="h-16 w-16 rounded-full overflow-hidden mr-4 bg-gray-100 items-center justify-center">
                {getRiderAccount(currentOrder?.rider)?.image?.url ? (
                  <Image
                    source={getRiderAccount(currentOrder?.rider).image.url}
                    style={{ width: "100%", height: "100%" }}
                  />
                ) : (
                  <Ionicons name="person" size={40} color="#9CA3AF" />
                )}
              </View>
              <View>
                <Text className="text-sm font-body text-gray-500">Rider</Text>
                <Text className="text-xl font-heading-bold text-black">
                  {getRiderAccount(currentOrder?.rider)?.first_name}{" "}
                  {getRiderAccount(currentOrder?.rider)?.last_name}
                </Text>
                {currentOrder && (
                  <View className="bg-[#A7EB0733] px-3 py-1 rounded-full mt-2 self-start">
                    <Text className="text-[10px] text-[#5D8200] font-body-bold">
                      {currentOrder.status.charAt(0).toUpperCase() +
                        currentOrder.status.slice(1).replace(/_/g, " ")}
                    </Text>
                  </View>
                )}
              </View>
            </View>
          </View>
        ) : (
          <Text className="text-2xl font-heading-bold text-black">
            Courier Delivery
          </Text>
        )}
      </View>

      <View>
        {/* Tracking UI */}
        <View className="flex-row">
          <View className="items-center mr-4 pt-3">
            <View className="h-5 w-5 rounded-full bg-blue-700 border-4 border-blue-200" />
            <View className="w-[1px] h-10 border-l-2 border-dotted border-black my-1" />
            <View className="h-5 w-5 rounded-full bg-oliveGreen border-4 border-green-100" />
          </View>

          <View className="flex-1">
            <TouchableOpacity
              onPress={() => onExpand("pickup")}
              disabled={isLocked}
              className="mb-4 justify-center h-14 border rounded-xl border-[#D9D9D999] px-2"
            >
              <Text
                className={`text-lg font-heading-regular ${
                  pickup ? "text-black" : "text-gray-400"
                }`}
              >
                {pickup || "Pick Up location"}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => onExpand("dropoff")}
              disabled={isLocked}
              className="justify-center h-14 border rounded-xl border-[#D9D9D999] px-2"
            >
              <Text
                className={`text-lg font-heading-regular ${
                  dropoff ? "text-black" : "text-gray-400"
                }`}
              >
                {dropoff || "Drop Off"}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Phone Field */}
        <View className="flex-row items-center mt-6 mb-4">
          <Ionicons name="call" size={24} color="black" className="mr-3" />
          <TextInput
            placeholder="Recipient Phone Number"
            placeholderTextColor="#9CA3AF"
            keyboardType="phone-pad"
            value={phone}
            onChangeText={setPhone}
            editable={!isLocked}
            className={`flex-1 font-body text-lg border h-14 px-4 rounded-xl border-[#D9D9D999] pb-1 ${
              isLocked ? "text-gray-500" : "text-black"
            }`}
          />
        </View>

        {/* Email Field */}
        <View className="flex-row items-center mb-1">
          <MaterialIcons
            name="email"
            size={24}
            color="black"
            className="mr-3"
          />
          <TextInput
            placeholder="Recipient Email Address"
            placeholderTextColor="#9CA3AF"
            keyboardType="email-address"
            autoCapitalize="none"
            value={email}
            onChangeText={setEmail}
            editable={!isLocked}
            className={`flex-1 font-body text-lg border h-14 px-4 rounded-xl border-[#D9D9D999] pb-1 ${
              isLocked ? "text-gray-500" : "text-black"
            }`}
          />
        </View>
        <Text className="text-[10px] font-body text-gray-400 ml-9 mb-4">
          Verification of receipt of items would be sent here
        </Text>

        {/* Vehicle Selection - Motorbike Card */}
        {!isKeyboardVisible &&
          currentStep !== "INPUT" &&
          currentStep !== "SEARCHING" &&
          pickup &&
          dropoff &&
          phone &&
          email && (
            <View className="bg-gray-50 p-5 rounded-2xl flex-row items-center justify-between mb-8">
              <View className="flex-row items-center">
                <View className="h-14 w-14 bg-white rounded-xl items-center justify-center mr-4 shadow-sm">
                  <MaterialIcons
                    name="directions-bike"
                    size={32}
                    color="#3DC75A"
                  />
                </View>
                <View>
                  <Text className="text-lg font-heading-bold text-black">
                    Motorbike
                  </Text>
                  <Text className="text-sm font-body text-gray-500">
                    {deliveryPreview
                      ? `${deliveryPreview.distance_km.toFixed(1)}km`
                      : "12mins"}
                  </Text>
                </View>
              </View>
              <Text className="text-xl font-heading-bold text-black">
                {currentOrder?.delivery_fee
                  ? `N${Number(currentOrder.delivery_fee).toLocaleString()}`
                  : deliveryPreview
                    ? `N${Number(deliveryPreview.delivery_fee).toLocaleString()}`
                    : "N12,000"}
              </Text>
            </View>
          )}

        {/* Action Buttons */}
        <View className="flex-row">
          {currentStep === "FOUND" ? (
            <>
              <TouchableOpacity
                onPress={onCancelOrder}
                className="flex-1 h-16 border-2 border-gray-200 rounded-2xl items-center justify-center mr-2"
              >
                <Text className="text-black font-heading-bold text-lg">
                  Cancel
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={onContinueToPayment}
                className="flex-[2.5] h-16 bg-primary rounded-2xl items-center justify-center ml-2"
              >
                <Text className="text-white font-heading-bold text-lg">
                  Continue to Payment
                </Text>
              </TouchableOpacity>
            </>
          ) : currentStep === "PAYMENT" ? (
            <View className="flex-1">
              <Text className="text-lg font-heading-bold text-black mb-4">
                Select Payment Method
              </Text>
              <TouchableOpacity
                onPress={() => onActivateOrder("cash_on_delivery")}
                disabled={isLoading}
                className="bg-gray-50 p-5 rounded-2xl flex-row items-center mb-3 border border-gray-100"
              >
                <View className="h-10 w-10 bg-white rounded-full items-center justify-center shadow-sm">
                  <Ionicons name="cash-outline" size={22} color="#3DC75A" />
                </View>
                <View className="ml-4 flex-1">
                  <Text className="text-base font-heading-bold text-black">
                    Cash on Delivery
                  </Text>
                  <Text className="text-xs font-body text-gray-500">
                    Pay when your items arrive
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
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
                className="bg-gray-50 p-5 rounded-2xl flex-row items-center mb-8 border border-gray-100"
              >
                <View className="h-10 w-10 bg-white rounded-full items-center justify-center shadow-sm">
                  <Ionicons name="card-outline" size={22} color="#3DC75A" />
                </View>
                <View className="ml-4 flex-1">
                  <Text className="text-base font-heading-bold text-black">
                    Online Payment
                  </Text>
                  <Text className="text-xs font-body text-gray-500">
                    Pay securely with Paystack
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
              </TouchableOpacity>

              <TouchableOpacity
                onPress={onGoBackFromPayment}
                disabled={isLoading}
                className="py-2"
              >
                <Text className="text-center text-gray-400 font-body-semibold">
                  Go Back
                </Text>
              </TouchableOpacity>
            </View>
          ) : (
            <Button
              title={currentStep === "SEARCHING" ? "Searching..." : "Continue"}
              onPress={onStartSearching}
              isLoading={isLoading}
              className={`h-16 flex-1 rounded-2xl ${
                pickup && dropoff && phone && email
                  ? "bg-primary"
                  : "bg-gray-200"
              }`}
              textStyle={{
                fontSize: 16,
                fontFamily: "NunitoSans_700Bold",
                color:
                  pickup && dropoff && phone && email ? "white" : "#9CA3AF",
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
      </View>
    </View>
  );
};

export default CustomerView;
