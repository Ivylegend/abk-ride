import { palette } from "@/constants/theme";
import { useAdaptiveLayout } from "@/hooks/use-adaptive-layout";
import { Place, useBookingStore } from "@/store/use-booking-store";
import { Ionicons } from "@expo/vector-icons";
import * as Location from "expo-location";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Keyboard,
  Modal,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import {
  GooglePlacesAutocomplete,
  GooglePlacesAutocompleteRef,
} from "react-native-google-places-autocomplete";
import { SafeAreaView } from "react-native-safe-area-context";

const GOOGLE_MAPS_API_KEY = process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY;

type Field = "pickup" | "dropoff";

interface PlaceSearchProps {
  visible: boolean;
  initialField: Field;
  onClose: () => void;
  /** Called once both stops are set. */
  onDone: () => void;
}

const inputStyles = (active: boolean) => ({
  container: { flex: 1 },
  textInputContainer: { backgroundColor: "transparent" },
  textInput: {
    height: 48,
    marginBottom: 0,
    borderRadius: 14,
    backgroundColor: active ? palette.surface : palette.canvas,
    borderWidth: active ? 1.5 : 0,
    borderColor: palette.ink,
    color: palette.ink,
    fontSize: 15,
    fontFamily: "Manrope_600SemiBold",
    paddingHorizontal: 14,
  },
  listView: {
    position: "absolute" as const,
    top: 54,
    left: -36,
    right: 0,
    backgroundColor: palette.surface,
    zIndex: 1000,
    elevation: 6,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: palette.line,
    maxHeight: 320,
  },
  row: { paddingVertical: 14, paddingHorizontal: 14, backgroundColor: palette.surface },
  separator: { height: 1, backgroundColor: palette.line },
  description: { fontFamily: "Manrope_500Medium", color: palette.ink, fontSize: 14 },
});

/**
 * Full-screen "Plan your trip" search with pickup + destination, current
 * location, and recent places.
 */
const PlaceSearch = ({ visible, initialField, onClose, onDone }: PlaceSearchProps) => {
  const { pickup, dropoff, setPickup, setDropoff, recentPlaces, addRecentPlace, serviceType } =
    useBookingStore();
  const { contentMaxWidth } = useAdaptiveLayout();
  const [active, setActive] = useState<Field>(initialField);
  const [locating, setLocating] = useState(false);
  const pickupRef = useRef<GooglePlacesAutocompleteRef>(null);
  const dropoffRef = useRef<GooglePlacesAutocompleteRef>(null);

  const [wasVisible, setWasVisible] = useState(visible);
  if (visible !== wasVisible) {
    setWasVisible(visible);
    if (visible) setActive(initialField);
  }

  useEffect(() => {
    if (!visible) return;
    const t = setTimeout(() => {
      pickupRef.current?.setAddressText(pickup?.address ?? "");
      dropoffRef.current?.setAddressText(dropoff?.address ?? "");
      (initialField === "pickup" ? pickupRef : dropoffRef).current?.focus();
    }, 250);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  const commit = (field: Field, place: Place) => {
    addRecentPlace(place);
    if (field === "pickup") {
      setPickup(place);
      pickupRef.current?.setAddressText(place.address);
      const hasDropoff = !!useBookingStore.getState().dropoff;
      if (hasDropoff) finish();
      else {
        setActive("dropoff");
        dropoffRef.current?.focus();
      }
    } else {
      setDropoff(place);
      dropoffRef.current?.setAddressText(place.address);
      const hasPickup = !!useBookingStore.getState().pickup;
      if (hasPickup) finish();
      else {
        setActive("pickup");
        pickupRef.current?.focus();
      }
    }
  };

  const finish = () => {
    Keyboard.dismiss();
    onDone();
  };

  const useCurrentLocation = async () => {
    try {
      setLocating(true);
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        Alert.alert("Location needed", "Allow location access to use your current position.");
        return;
      }
      const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      const [geo] = await Location.reverseGeocodeAsync(loc.coords).catch(() => []);
      const address = geo
        ? [geo.name || geo.street, geo.district || geo.city].filter(Boolean).join(", ")
        : "Current location";
      commit(active, {
        address: address || "Current location",
        coordinate: { latitude: loc.coords.latitude, longitude: loc.coords.longitude },
      });
    } catch {
      Alert.alert("Couldn't get location", "Please try again or search for the address.");
    } finally {
      setLocating(false);
    }
  };

  const placesInput = (field: Field) => (
    <GooglePlacesAutocomplete
      ref={field === "pickup" ? pickupRef : dropoffRef}
      placeholder={
        field === "pickup"
          ? serviceType === "ride"
            ? "Pickup location"
            : "Where should we collect it?"
          : serviceType === "ride"
            ? "Where to?"
            : "Where is it going?"
      }
      fetchDetails
      minLength={2}
      debounce={250}
      onPress={(data, details) => {
        const lat = details?.geometry?.location?.lat;
        const lng = details?.geometry?.location?.lng;
        if (lat == null || lng == null) return;
        commit(field, { address: data.description, coordinate: { latitude: lat, longitude: lng } });
      }}
      query={{ key: GOOGLE_MAPS_API_KEY, language: "en", components: "country:ng" }}
      textInputProps={{
        onFocus: () => setActive(field),
        placeholderTextColor: palette.subtle,
        clearButtonMode: "while-editing",
      }}
      styles={inputStyles(active === field)}
      enablePoweredByContainer={false}
      keyboardShouldPersistTaps="handled"
      listViewDisplayed={active === field ? "auto" : false}
    />
  );

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose} presentationStyle="fullScreen">
      <SafeAreaView className="flex-1 bg-surface" edges={["top", "bottom"]}>
        <View style={{ width: "100%", maxWidth: contentMaxWidth, alignSelf: "center", flex: 1 }}>
          <View className="flex-row items-center px-5 pb-3 pt-2">
            <Pressable
              onPress={onClose}
              hitSlop={10}
              accessibilityLabel="Close search"
              className="h-11 w-11 items-center justify-center rounded-full bg-canvas"
            >
              <Ionicons name="close" size={22} color={palette.ink} />
            </Pressable>
            <Text className="ml-3 flex-1 font-heading-extrabold text-xl text-ink">
              {serviceType === "ride" ? "Plan your ride" : "Plan your delivery"}
            </Text>
          </View>

          {/* Inputs */}
          <View className="z-50 mx-5 flex-row rounded-[22px] border border-line bg-surface p-3">
            <View className="mr-3 w-6 items-center pt-[18px]">
              <View className="h-3 w-3 rounded-full bg-brand" />
              <View className="my-1 h-[38px] w-[2px] bg-line-strong" />
              <View className="h-3 w-3 rounded-[2px] bg-ink" />
            </View>
            <View className="flex-1">
              <View style={{ zIndex: active === "pickup" ? 30 : 10 }} className="mb-2 h-12">
                {placesInput("pickup")}
              </View>
              <View style={{ zIndex: active === "dropoff" ? 30 : 10 }} className="h-12">
                {placesInput("dropoff")}
              </View>
            </View>
          </View>

          <ScrollView className="mt-3 flex-1" keyboardShouldPersistTaps="handled">
            <Pressable
              onPress={useCurrentLocation}
              disabled={locating}
              className="mx-5 flex-row items-center border-b border-line py-4"
            >
              <View className="mr-3.5 h-10 w-10 items-center justify-center rounded-full bg-brand-soft">
                {locating ? (
                  <ActivityIndicator size="small" color={palette.brand} />
                ) : (
                  <Ionicons name="navigate" size={18} color={palette.brandDeep} />
                )}
              </View>
              <View className="flex-1">
                <Text className="font-body-bold text-[15px] text-ink">Use my current location</Text>
                <Text className="font-body text-xs text-muted">
                  Set as {active === "pickup" ? "pickup" : "destination"}
                </Text>
              </View>
            </Pressable>

            {recentPlaces.length > 0 && (
              <Text className="mx-5 mb-1 mt-5 font-body-bold text-xs uppercase tracking-[1.2px] text-subtle">
                Recent
              </Text>
            )}
            {recentPlaces.map((p) => (
              <Pressable
                key={p.id}
                onPress={() => commit(active, { address: p.address, coordinate: p.coordinate })}
                className="mx-5 flex-row items-center border-b border-line py-3.5"
              >
                <View className="mr-3.5 h-10 w-10 items-center justify-center rounded-full bg-canvas">
                  <Ionicons name="time-outline" size={18} color={palette.ink} />
                </View>
                <View className="flex-1">
                  <Text numberOfLines={1} className="font-body-semibold text-[15px] text-ink">
                    {p.title}
                  </Text>
                  {!!p.subtitle && (
                    <Text numberOfLines={1} className="font-body text-xs text-muted">
                      {p.subtitle}
                    </Text>
                  )}
                </View>
                <Ionicons name="arrow-forward" size={16} color={palette.subtle} />
              </Pressable>
            ))}

            {!GOOGLE_MAPS_API_KEY && (
              <View className="mx-5 mt-6 rounded-[18px] bg-amber-soft p-4">
                <Text className="font-body-bold text-sm text-ink">Address search is off</Text>
                <Text className="mt-1 font-body text-xs leading-5 text-muted">
                  Set EXPO_PUBLIC_GOOGLE_MAPS_API_KEY in your .env to enable place search. You
                  can still use your current location.
                </Text>
              </View>
            )}
          </ScrollView>
        </View>
      </SafeAreaView>
    </Modal>
  );
};

export default PlaceSearch;
