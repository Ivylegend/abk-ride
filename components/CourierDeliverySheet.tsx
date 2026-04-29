import {
  acceptAndActivateOrderBid,
  cancelOrder,
  createOrder,
  listOrderBids,
  OrderBid,
  PaymentMethod,
  previewDeliveryPrice,
  PreviewDeliveryPriceResponse,
  verifyDropoffOtpAndCompleted,
  verifyPickupOtpAndInTransit,
} from "@/lib/actions/orders.actions";
import { useAuthStore } from "@/store/auth-store";
import { getMyRiderProfile } from "@/lib/actions/riders.actions";
import { getErrorMessage } from "@/lib/client";
import { useRealtime } from "@/providers/RealtimeProvider";
import { useDeliveryStore } from "@/store/use-delivery-store";
import { useUserType } from "@/store/use-user-type";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import * as WebBrowser from "expo-web-browser";
import React, { useCallback, useEffect, useState } from "react";
import {
  Alert,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  TouchableWithoutFeedback,
  useWindowDimensions,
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

const CourierDeliverySheet = ({
  isMapInteracting,
}: {
  isMapInteracting?: SharedValue<number>;
}) => {
  const { userType } = useUserType();
  const isRider = userType === "rider";
  const insets = useSafeAreaInsets();
  const { height: screenHeight } = useWindowDimensions();
  const { user } = useAuthStore();
  const queryClient = useQueryClient();
  const { orders, jobBids, activeRiderLocation, trackRiderLocation } =
    useRealtime();

  // Rider Profile for matching
  const { data: riderProfile } = useQuery({
    queryKey: ["riderProfile"],
    queryFn: getMyRiderProfile,
    enabled: isRider,
  });

  // Shared State
  const [isExpanded, setIsExpanded] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isKeyboardVisible, setKeyboardVisible] = useState(false);

  // Customer Form State
  const {
    serviceType,
    pickup,
    dropoff,
    pickupCoords,
    dropoffCoords,
    currentStep,
    activeOrder,
    setServiceType,
    setPickup,
    setDropoff,
    setPickupCoords,
    setDropoffCoords,
    setCurrentStep,
    setActiveOrder,
    clearDelivery,
    addRecentLocation,
  } = useDeliveryStore();

  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [selectedVehicleType, setSelectedVehicleType] = useState<string | null>(
    "car",
  );
  const [selectedPaymentMethod, setSelectedPaymentMethod] =
    useState<PaymentMethod | null>(null);
  const [activeInput, setActiveInput] = useState<"pickup" | "dropoff">(
    "pickup",
  );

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
  const isReceiverInfoComplete =
    serviceType === "ride" ? true : Boolean(phone && email);
  const isRequestReady = Boolean(
    pickup && dropoff && selectedVehicleType && isReceiverInfoComplete,
  );

  useEffect(() => {
    if (!isRider && isRequestReady && currentStep === "INPUT") {
      setCurrentStep("READY");
    } else if (!isRider && !isRequestReady && currentStep === "READY") {
      setCurrentStep("INPUT");
    }
  }, [currentStep, isRequestReady, isRider, setCurrentStep]);

  useEffect(() => {
    if (serviceType === "ride") {
      setSelectedVehicleType((current) =>
        current && current !== "courier_bike" ? current : "car",
      );
    } else {
      setSelectedVehicleType("courier_bike");
      setSelectedPaymentMethod(null);
    }
  }, [serviceType]);

  const resetCustomerForm = useCallback(() => {
    setCurrentStep("INPUT");
    setActiveOrder(null);
    clearDelivery();
    setPhone("");
    setEmail("");
    setSelectedVehicleType(serviceType === "ride" ? "car" : "courier_bike");
    setSelectedPaymentMethod(null);
    trackRiderLocation(null);
    setDeliveryPreview(null);
  }, [
    serviceType,
    trackRiderLocation,
    clearDelivery,
    setCurrentStep,
    setActiveOrder,
  ]);

  // Customer/Rider Logic: Sync real-time bids and order status
  useEffect(() => {
    if (activeOrder) {
      const updatedOrder = orders.find((o) => o.id === activeOrder.id);
      if (updatedOrder) {
        // Avoid overwriting activeOrder with a stale version from the global list
        const isNewerStatus =
          (updatedOrder.status === "rider_assigned" &&
            activeOrder.status === "searching") ||
          (updatedOrder.status === "accepted" &&
            activeOrder.status === "rider_assigned");

        if (isNewerStatus || (!activeOrder.rider && updatedOrder.rider)) {
          setActiveOrder(updatedOrder);
        }

        if (!isRider) {
          if (updatedOrder.status === "rider_assigned") {
            console.log("Rider assigned (bid accepted):", updatedOrder);
            if (currentStep === "SEARCHING") {
              setCurrentStep("FOUND");
            }
            trackRiderLocation(updatedOrder.id);
          } else if (updatedOrder.status === "cancelled") {
            resetCustomerForm();
          } else if (
            updatedOrder.status === "searching" &&
            currentStep === "INPUT"
          ) {
            // Only auto-transition to SEARCHING if we are still at the input stage
            // and an external update suggests the order is already searching.
            setCurrentStep("SEARCHING");
          }
        }
      }
    }
  }, [
    orders,
    isRider,
    trackRiderLocation,
    activeOrder,
    resetCustomerForm,
    currentStep,
    setActiveOrder,
    setCurrentStep,
  ]);

  // Fetch initial bids when searching starts
  useEffect(() => {
    if (activeOrder?.id && currentStep === "SEARCHING") {
      const fetchBids = async () => {
        try {
          const bids = await listOrderBids(activeOrder.id);
          setOrderBids(bids);
        } catch (error) {
          console.error("Failed to fetch order bids:", error);
        }
      };
      fetchBids();
    }
  }, [activeOrder?.id, currentStep]);

  // Sync real-time bids
  useEffect(() => {
    if (activeOrder?.id && currentStep === "SEARCHING") {
      const newBids = jobBids.filter((b) => b.order_id === activeOrder.id);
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
  }, [jobBids, activeOrder?.id, currentStep]);

  // Order Timeout Logic (1 minute if no bids)
  useEffect(() => {
    let timeoutId: any;

    if (currentStep === "SEARCHING" && orderBids.length === 0) {
      timeoutId = setTimeout(() => {
        Alert.alert(
          "Search Timeout",
          `We couldn't find any ${
            serviceType === "ride" ? "riders" : "couriers"
          } nearby right now. Please try again.`,
          [{ text: "OK", onPress: resetCustomerForm }],
        );
      }, 60000);
    }

    return () => {
      if (timeoutId) clearTimeout(timeoutId);
    };
  }, [currentStep, orderBids.length, resetCustomerForm, serviceType]);

  const startSearching = async () => {
    if (!selectedPaymentMethod) {
      Alert.alert("Payment method required", "Choose how you want to pay first.");
      return;
    }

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
        receiver: {
          recipient_phone:
            serviceType === "ride"
              ? user?.phone_number || "00000000000"
              : phone,
          recipient_email:
            serviceType === "ride"
              ? user?.email || "ride@abk.local"
              : email,
        },
      });
      if (response) {
        setActiveOrder(response);
        setCurrentStep("SEARCHING");
        queryClient.invalidateQueries({ queryKey: ["order"] });
        queryClient.invalidateQueries({ queryKey: ["orders"] });
        queryClient.invalidateQueries({ queryKey: ["riderProfile"] });
      }
    } catch (error) {
      Alert.alert("Order Error", getErrorMessage(error));
    } finally {
      setIsLoading(false);
    }
  };

  const handleAcceptBid = async (bidId: string) => {
    if (!activeOrder || !selectedPaymentMethod) {
      Alert.alert(
        "Missing payment method",
        "Choose a payment method before accepting a bid.",
      );
      setCurrentStep("PAYMENT");
      return;
    }

    try {
      setIsLoading(true);
      const response = await acceptAndActivateOrderBid(activeOrder.id, bidId, {
        payment_method: selectedPaymentMethod,
      });

      if (selectedPaymentMethod === "paystack" && response.paystack_authorization_url) {
        await WebBrowser.openBrowserAsync(response.paystack_authorization_url);
      }

      setActiveOrder(response);
      setCurrentStep("FOUND");
      setOrderBids((prev) => prev.filter((bid) => bid.id === bidId));
      trackRiderLocation(response.id);
      queryClient.invalidateQueries({ queryKey: ["order"] });
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      queryClient.invalidateQueries({ queryKey: ["riderProfile"] });
    } catch (error) {
      Alert.alert("Bid selection error", getErrorMessage(error));
    } finally {
      setIsLoading(false);
    }
  };

  const handleCancelOrder = async () => {
    if (activeOrder?.id) {
      try {
        setIsLoading(true);
        await cancelOrder(activeOrder.id);
        queryClient.invalidateQueries({ queryKey: ["order"] });
        queryClient.invalidateQueries({ queryKey: ["orders"] });
        queryClient.invalidateQueries({ queryKey: ["riderProfile"] });
        resetCustomerForm();
      } catch (error) {
        Alert.alert("Cancel Error", getErrorMessage(error));
      } finally {
        setIsLoading(false);
      }
    } else {
      resetCustomerForm();
    }
  };

  const handleActivateOrder = async (method: PaymentMethod) => {
    setSelectedPaymentMethod(method);
  };

  // Rider Actions
  const handleRiderAccept = async (orderId: string) => {};

  const handleRiderArrivePickup = async (orderId: string) => {
    // This status transition might be handled by the backend automatically or we could add an action
  };

  const handleVerifyPickupOTP = async (orderId: string, otp: string) => {
    await verifyPickupOtpAndInTransit(orderId, otp);
    queryClient.invalidateQueries({ queryKey: ["order"] });
    queryClient.invalidateQueries({ queryKey: ["orders"] });
    queryClient.invalidateQueries({ queryKey: ["riderProfile"] });
    // Real-time listener will update states
  };

  const handleVerifyDropoffOTP = async (orderId: string, otp: string) => {
    await verifyDropoffOtpAndCompleted(orderId, otp);
    queryClient.invalidateQueries({ queryKey: ["order"] });
    queryClient.invalidateQueries({ queryKey: ["orders"] });
    queryClient.invalidateQueries({ queryKey: ["riderProfile"] });
    // Real-time listener will update states
  };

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

  const customerHeightRatio =
    currentStep === "SEARCHING" || currentStep === "FOUND" || currentStep === "PAYMENT"
      ? 0.62
      : 0.54;
  const maxSheetHeight = Math.max(
    screenHeight * (isRider ? 0.62 : customerHeightRatio),
    420,
  );

  if (isExpanded) {
    return (
      <LocationSelectionView
        insets={insets}
        serviceType={serviceType}
        pickup={pickup}
        setPickup={setPickup}
        dropoff={dropoff}
        setDropoff={setDropoff}
        activeInput={activeInput}
        onCollapse={() => setIsExpanded(false)}
        onSelectLocation={(name, lat, lng) => {
          if (activeInput === "pickup") {
            setPickup(name);
            if (lat && lng) {
              setPickupCoords({ lat, lng });
              addRecentLocation(name, lat, lng);
            }
          } else {
            setDropoff(name);
            if (lat && lng) {
              setDropoffCoords({ lat, lng });
              addRecentLocation(name, lat, lng);
            }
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
          o.rider?.id === riderProfile?.id &&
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
          className="rounded-t-[40px] border-t border-[#D5F0DB] bg-white px-6 pb-8 pt-6 shadow-2xl"
          style={[animatedContainerStyle, { maxHeight: maxSheetHeight }]}
        >
          {isRider ? (
            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{ paddingBottom: 20 }}
            >
              <RiderView
                currentOrder={riderActiveOrder || null}
                onAcceptOrder={handleRiderAccept}
                onArrivePickup={handleRiderArrivePickup}
                onVerifyPickupOTP={handleVerifyPickupOTP}
                onVerifyDropoffOTP={handleVerifyDropoffOTP}
              />
            </ScrollView>
          ) : (
            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{ paddingBottom: 20 }}
            >
              <CustomerView
                serviceType={serviceType}
                setServiceType={setServiceType}
                currentStep={currentStep}
                pickup={pickup}
                dropoff={dropoff}
                phone={phone}
                setPhone={setPhone}
                email={email}
                setEmail={setEmail}
                orderBids={orderBids}
              currentOrder={activeOrder}
              deliveryPreview={deliveryPreview}
              isLoading={isLoading}
              isKeyboardVisible={isKeyboardVisible}
              activeRiderLocation={activeRiderLocation}
              selectedVehicleType={selectedVehicleType}
              setSelectedVehicleType={setSelectedVehicleType}
              selectedPaymentMethod={selectedPaymentMethod}
              setSelectedPaymentMethod={setSelectedPaymentMethod}
              onExpand={(field) => {
                setActiveInput(field);
                setIsExpanded(true);
              }}
              onStartSearching={startSearching}
              onCancelOrder={handleCancelOrder}
              onAcceptBid={handleAcceptBid}
              onActivateOrder={handleActivateOrder}
              onContinueToPayment={() => setCurrentStep("PAYMENT")}
              onGoBackFromPayment={() => {
                setCurrentStep("READY");
              }}
            />
            </ScrollView>
          )}
        </Animated.View>
      </TouchableWithoutFeedback>
    </KeyboardAvoidingView>
  );
};

export default CourierDeliverySheet;
