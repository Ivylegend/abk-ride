import {
  acceptOrderBid,
  activateOrder,
  createOrder,
  listOrderBids,
  OrderBid,
  OrderRead,
  previewDeliveryPrice,
  PreviewDeliveryPriceResponse,
} from "@/lib/actions/orders.actions";
import { getMyRiderProfile } from "@/lib/actions/riders.actions";
import { getErrorMessage } from "@/lib/client";
import { useRealtime } from "@/providers/RealtimeProvider";
import { useUserType } from "@/store/use-user-type";
import { useQuery } from "@tanstack/react-query";
import React, { useCallback, useEffect, useState } from "react";
import {
  Alert,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  TouchableWithoutFeedback,
} from "react-native";
import Animated, {
  SharedValue,
  useAnimatedStyle,
  withSpring,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import CustomerView from "./delivery/CustomerView";
import LocationSelectionView from "./delivery/LocationSelectionView";
import RiderView from "./delivery/RiderView";

type DeliveryStep = "INPUT" | "READY" | "SEARCHING" | "FOUND" | "PAYMENT";

const CourierDeliverySheet = ({
  isMapInteracting,
}: {
  isMapInteracting?: SharedValue<number>;
}) => {
  const { userType } = useUserType();
  const isRider = userType === "rider";
  const insets = useSafeAreaInsets();
  const { orders, jobBids, trackRiderLocation } = useRealtime();

  // Rider Profile for matching
  const { data: riderProfile } = useQuery({
    queryKey: ["riderProfile"],
    queryFn: getMyRiderProfile,
    enabled: isRider,
  });

  // Shared State
  const [isExpanded, setIsExpanded] = useState(false);
  const [currentStep, setCurrentStep] = useState<DeliveryStep>("INPUT");
  const [currentOrder, setCurrentOrder] = useState<OrderRead | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isKeyboardVisible, setKeyboardVisible] = useState(false);

  // Customer Form State
  const [pickup, setPickup] = useState("");
  const [dropoff, setDropoff] = useState("");
  const [phone, setPhone] = useState("");
  const [activeInput, setActiveInput] = useState<"pickup" | "dropoff">(
    "pickup",
  );
  const [pickupCoords, setPickupCoords] = useState<{
    lat: number;
    lng: number;
  } | null>(null);
  const [dropoffCoords, setDropoffCoords] = useState<{
    lat: number;
    lng: number;
  } | null>(null);

  const [orderBids, setOrderBids] = useState<OrderBid[]>([]);
  const [deliveryPreview, setDeliveryPreview] =
    useState<PreviewDeliveryPriceResponse | null>(null);

  // Sync Price Preview
  useEffect(() => {
    if (pickup && dropoff && currentStep === "READY") {
      const getPreview = async () => {
        try {
          const preview = await previewDeliveryPrice({
            pickup: {
              address: pickup,
              lat: pickupCoords?.lat || 6.5244,
              lng: pickupCoords?.lng || 3.3792,
            },
            dropoff: {
              address: dropoff,
              lat: dropoffCoords?.lat || 6.455,
              lng: dropoffCoords?.lng || 3.3941,
            },
          });
          setDeliveryPreview(preview);
        } catch (error) {
          console.error("Failed to get delivery preview:", error);
        }
      };
      getPreview();
    } else {
      setDeliveryPreview(null);
    }
  }, [pickup, dropoff, currentStep, pickupCoords, dropoffCoords]);

  // Keyboard listeners
  useEffect(() => {
    const showEvent =
      Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";
    const hideEvent =
      Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";
    const s1 = Keyboard.addListener(showEvent, () => setKeyboardVisible(true));
    const s2 = Keyboard.addListener(hideEvent, () => setKeyboardVisible(false));
    return () => {
      s1.remove();
      s2.remove();
    };
  }, []);

  // Customer Logic: Auto-transition to READY
  useEffect(() => {
    if (!isRider && pickup && dropoff && phone && currentStep === "INPUT") {
      setCurrentStep("READY");
    } else if (
      !isRider &&
      (!pickup || !dropoff || !phone) &&
      currentStep === "READY"
    ) {
      setCurrentStep("INPUT");
    }
  }, [pickup, dropoff, phone, currentStep, isRider]);

  const resetCustomerForm = useCallback(() => {
    setCurrentStep("INPUT");
    setCurrentOrder(null);
    setPickup("");
    setDropoff("");
    setPhone("");
    setPickupCoords(null);
    setDropoffCoords(null);
    trackRiderLocation(null);
    setDeliveryPreview(null);
  }, [trackRiderLocation]);

  // Customer/Rider Logic: Sync real-time bids and order status
  useEffect(() => {
    if (currentOrder) {
      const updatedOrder = orders.find((o) => o.id === currentOrder.id);
      if (updatedOrder) {
        setCurrentOrder(updatedOrder);

        if (!isRider) {
          if (updatedOrder.status === "rider_assigned") {
            setCurrentStep("FOUND");
            trackRiderLocation(updatedOrder.id);
          } else if (updatedOrder.status === "cancelled") {
            resetCustomerForm();
          } else if (updatedOrder.status === "searching") {
            setCurrentStep("SEARCHING");
          }
        }
      }
    }
  }, [orders, isRider, trackRiderLocation, currentOrder, resetCustomerForm]);

  // Fetch initial bids when searching starts
  useEffect(() => {
    if (currentOrder?.id && currentStep === "SEARCHING") {
      const fetchBids = async () => {
        try {
          const bids = await listOrderBids(currentOrder.id);
          setOrderBids(bids);
        } catch (error) {
          console.error("Failed to fetch order bids:", error);
        }
      };
      fetchBids();
    }
  }, [currentOrder?.id, currentStep]);

  // Sync real-time bids
  useEffect(() => {
    if (currentOrder?.id && currentStep === "SEARCHING") {
      const newBids = jobBids.filter((b) => b.order_id === currentOrder.id);
      if (newBids.length > 0) {
        setOrderBids((prev) => {
          const merged = [...prev];
          newBids.forEach((nb) => {
            const index = merged.findIndex((b) => b.id === nb.id);
            if (index > -1) {
              merged[index] = nb as any;
            } else {
              merged.push(nb as any);
            }
          });
          return merged;
        });
      }
    }
  }, [jobBids, currentOrder?.id, currentStep]);

  // Order Timeout Logic (1 minute if no bids)
  useEffect(() => {
    let timeoutId: any;

    if (currentStep === "SEARCHING" && orderBids.length === 0) {
      timeoutId = setTimeout(() => {
        Alert.alert(
          "Search Timeout",
          "We couldn't find any couriers nearby right now. Please try again.",
          [{ text: "OK", onPress: resetCustomerForm }],
        );
      }, 60000);
    }

    return () => {
      if (timeoutId) clearTimeout(timeoutId);
    };
  }, [currentStep, orderBids.length, resetCustomerForm]);

  const startSearching = async () => {
    try {
      setIsLoading(true);
      const response = await createOrder({
        pickup: {
          address: pickup,
          lat: pickupCoords?.lat || 6.5244,
          lng: pickupCoords?.lng || 3.3792,
        },
        dropoff: {
          address: dropoff,
          lat: dropoffCoords?.lat || 6.455,
          lng: dropoffCoords?.lng || 3.3941,
        },
        receiver: { recipient_phone: phone, recipient_email: "" },
      });
      if (response) {
        setCurrentOrder(response);
        setCurrentStep("SEARCHING");
      }
    } catch (error) {
      Alert.alert("Order Error", getErrorMessage(error));
    } finally {
      setIsLoading(false);
    }
  };

  const handleAcceptBid = async (bidId: string) => {
    if (!currentOrder) return;
    try {
      setIsLoading(true);
      const updatedOrder = await acceptOrderBid(currentOrder.id, bidId);
      setCurrentOrder(updatedOrder);
    } catch (error) {
      Alert.alert("Error", getErrorMessage(error));
    } finally {
      setIsLoading(false);
    }
  };

  const handleActivateOrder = async (
    method: "cash_on_delivery" | "paystack",
  ) => {
    if (!currentOrder) return;
    try {
      setIsLoading(true);
      const response = await activateOrder(currentOrder.id, {
        payment_method: method,
      });
      if (response) {
        setCurrentOrder(response);
        Alert.alert("Success", "Order activated successfully!");
      }
    } catch (error) {
      Alert.alert("Payment Error", getErrorMessage(error));
    } finally {
      setIsLoading(false);
    }
  };

  // Rider Actions
  const handleRiderAccept = async (orderId: string) => {};

  const handleRiderArrivePickup = async (orderId: string) => {
    // This state is handled locally by RiderView mostly, but we could sync here
  };

  const handleRiderPickupComplete = async (orderId: string) => {};

  const handleRiderDropoffComplete = async (orderId: string) => {};

  const animatedContainerStyle = useAnimatedStyle(() => ({
    transform: [
      {
        translateY: withSpring(isMapInteracting?.value ? 150 : 0, {
          damping: 20,
          stiffness: 90,
        }),
      },
    ],
  }));

  if (isExpanded) {
    return (
      <LocationSelectionView
        insets={insets}
        pickup={pickup}
        setPickup={setPickup}
        dropoff={dropoff}
        setDropoff={setDropoff}
        activeInput={activeInput}
        onCollapse={() => setIsExpanded(false)}
        onSelectLocation={(name, lat, lng) => {
          if (activeInput === "pickup") {
            setPickup(name);
            if (lat && lng) setPickupCoords({ lat, lng });
          } else {
            setDropoff(name);
            if (lat && lng) setDropoffCoords({ lat, lng });
          }
          setIsExpanded(false);
        }}
      />
    );
  }

  // Determine the active order for the rider (one assigned specifically to them)
  const riderActiveOrder = isRider
    ? orders.find(
        (o) =>
          o.rider_id === riderProfile?.id &&
          o.status !== "delivered" &&
          o.status !== "cancelled",
      )
    : null;

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={{ position: "absolute", bottom: 0, left: 0, right: 0 }}
      keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 20}
    >
      <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
        <Animated.View
          className="bg-white rounded-t-[40px] p-8 shadow-2xl"
          style={animatedContainerStyle}
        >
          {isRider ? (
            <RiderView
              currentOrder={riderActiveOrder || null}
              onAcceptOrder={handleRiderAccept}
              onArrivePickup={handleRiderArrivePickup}
              onPickupComplete={handleRiderPickupComplete}
              onDropoffComplete={handleRiderDropoffComplete}
            />
          ) : (
            <CustomerView
              currentStep={currentStep}
              pickup={pickup}
              dropoff={dropoff}
              phone={phone}
              setPhone={setPhone}
              orderBids={orderBids}
              currentOrder={currentOrder}
              deliveryPreview={deliveryPreview}
              isLoading={isLoading}
              isKeyboardVisible={isKeyboardVisible}
              onExpand={(field) => {
                setActiveInput(field);
                setIsExpanded(true);
              }}
              onStartSearching={startSearching}
              onCancelOrder={resetCustomerForm}
              onAcceptBid={handleAcceptBid}
              onActivateOrder={handleActivateOrder}
              onContinueToPayment={() => setCurrentStep("PAYMENT")}
              onGoBackFromPayment={() => setCurrentStep("FOUND")}
            />
          )}
        </Animated.View>
      </TouchableWithoutFeedback>
    </KeyboardAvoidingView>
  );
};

export default CourierDeliverySheet;
