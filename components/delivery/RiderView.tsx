import { OrderRead } from "@/lib/actions/orders.actions";
import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import React, { useState } from "react";
import { Text, TouchableOpacity, View } from "react-native";
import Button from "../ui/button";
import SlideButton from "./SlideButton";

interface RiderViewProps {
  currentOrder: OrderRead | null;
  onAcceptOrder: (orderId: string) => void;
  onArrivePickup: (orderId: string) => void;
  onPickupComplete: (orderId: string) => void;
  onDropoffComplete: (orderId: string) => void;
}

type RiderStep =
  | "OFFLINE"
  | "ONLINE"
  | "INCOMING"
  | "ACCEPTED"
  | "ARRIVED"
  | "PICKED_UP";

const RiderView = ({
  currentOrder,
  onAcceptOrder,
  onArrivePickup,
  onPickupComplete,
  onDropoffComplete,
}: RiderViewProps) => {
  const [isOnline, setIsOnline] = useState(false);

  // For demo/UI development, if no real order, show stats if online
  // If we have an order, show the specific step
  const getStep = (): RiderStep => {
    if (!isOnline) return "OFFLINE";
    if (!currentOrder) return "ONLINE";
    if (currentOrder.status === "searching") return "INCOMING";
    if (currentOrder.status === "rider_assigned") return "ACCEPTED";
    if (currentOrder.status === "at_pickup") return "ARRIVED";
    if (currentOrder.status === "in_transit") return "PICKED_UP";
    return "ONLINE";
  };

  const step = getStep();

  if (step === "OFFLINE" || step === "ONLINE") {
    return (
      <View className="py-2">
        <View className="flex-row justify-between mb-8 px-2">
          <View>
            <Text className="text-gray-400 font-body mb-2">
              Trips Completed
            </Text>
            <Text className="text-3xl font-heading-bold text-black">
              12 / 16
            </Text>
          </View>
          <View>
            <Text className="text-gray-400 font-body mb-2">Online Hours</Text>
            <Text className="text-3xl font-heading-bold text-black">
              12 : 02 : 78
            </Text>
          </View>
        </View>

        <Button
          title={isOnline ? "Go Offline" : "Go Online"}
          onPress={() => setIsOnline(!isOnline)}
          className={isOnline ? "bg-gray-200" : "bg-primary"}
          textStyle={{
            color: "white",
            fontFamily: "NunitoSans_700Bold",
          }}
        />
      </View>
    );
  }

  if (step === "INCOMING") {
    return (
      <View className="py-2">
        <Text className="text-2xl font-heading-bold text-black mb-6">
          N12,000 Ride
        </Text>
        <View className="h-[2px] bg-primary w-full mb-6" />

        <View className="flex-row mb-8">
          <View className="items-center mr-4 pt-1">
            <View className="h-4 w-4 rounded-full bg-blue-700" />
            <View className="w-[1px] h-8 border-l border-dashed border-black my-1" />
            <View className="h-4 w-4 rounded-full bg-oliveGreen" />
          </View>
          <View className="flex-1">
            <Text className="text-base font-body-semibold text-black mb-4">
              Abeokuta St 8
            </Text>
            <Text className="text-base font-body-semibold text-black">
              University Of Lagos, Akoka
            </Text>
          </View>
        </View>

        <View className="flex-row items-center mb-8">
          <View className="h-12 w-12 rounded-full overflow-hidden mr-4 bg-gray-100">
            <Image
              source="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=200&auto=format&fit=crop"
              style={{ width: "100%", height: "100%" }}
            />
          </View>
          <View>
            <Text className="text-xs font-body text-gray-500">Customer</Text>
            <Text className="text-lg font-heading-bold text-black">
              Simon Olanrewaju
            </Text>
          </View>
        </View>

        <Button
          title="Accept"
          onPress={() => onAcceptOrder(currentOrder!.id)}
          textStyle={{ fontFamily: "NunitoSans_700Bold" }}
        />
      </View>
    );
  }

  // Active Order States (Accepted, Arrived, Picked Up)
  return (
    <View className="py-2">
      <View className="flex-row items-center justify-between mb-10">
        <View className="flex-row items-center">
          <View className="h-14 w-14 rounded-full overflow-hidden mr-4 bg-gray-100">
            <Image
              source="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=200&auto=format&fit=crop"
              style={{ width: "100%", height: "100%" }}
            />
          </View>
          <View>
            <Text className="text-xs font-body text-gray-500">Customer</Text>
            <Text className="text-lg font-heading-bold text-black">
              Simon Olanrewaju
            </Text>
          </View>
        </View>

        <TouchableOpacity className="h-12 w-12 rounded-full border border-gray-200 items-center justify-center">
          <Ionicons name="call-outline" size={24} color="black" />
        </TouchableOpacity>
      </View>

      {step === "ACCEPTED" && (
        <Button
          title="Arrive Pickup"
          onPress={() => onArrivePickup(currentOrder!.id)}
          textStyle={{ fontFamily: "NunitoSans_700Bold" }}
        />
      )}

      {step === "ARRIVED" && (
        <View className="items-center">
          <SlideButton
            title="Slide to Pick up"
            onComplete={() => onPickupComplete(currentOrder!.id)}
          />
        </View>
      )}

      {step === "PICKED_UP" && (
        <View className="items-center">
          <SlideButton
            title="Slide to Drop Off"
            onComplete={() => onDropoffComplete(currentOrder!.id)}
          />
        </View>
      )}
    </View>
  );
};

export default RiderView;
