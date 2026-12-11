import { palette } from "@/constants/theme";
import { useAdaptiveLayout } from "@/hooks/use-adaptive-layout";
import { Place, useBookingStore } from "@/store/use-booking-store";
import { Ionicons } from "@expo/vector-icons";
import * as Location from "expo-location";
import { LatLng } from "@/lib/geo";
import { searchMockPlaces } from "@/lib/mock/places";
import React, { useEffect, useImperativeHandle, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Keyboard,
  Modal,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  type TextInputInstance,
  View,
} from "react-native";
import {
  GooglePlacesAutocomplete,
  GooglePlacesAutocompleteRef,
} from "react-native-google-places-autocomplete";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";

const GOOGLE_MAPS_API_KEY = process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY;

type Field = "pickup" | "dropoff";

/** Without a Google key, search runs over demo places around the user. */
const DEMO_SEARCH = !GOOGLE_MAPS_API_KEY;
const FALLBACK_CENTER: LatLng = { latitude: 6.5244, longitude: 3.3792 };

/** Plain input exposing the bits of the Google input's ref we use. */
function DemoPlaceInput({
  ref,
  placeholder,
  active,
  onFocus,
  onQuery,
}: {
  ref: React.Ref<GooglePlacesAutocompleteRef>;
  placeholder: string;
  active: boolean;
  onFocus: () => void;
  onQuery: (q: string) => void;
}) {
  const input = useRef<TextInputInstance>(null);
  const [text, setText] = useState("");
  useImperativeHandle(
    ref,
    () =>
      ({
        setAddressText: (t: string) => setText(t),
        getAddressText: () => text,
        focus: () => input.current?.focus(),
        blur: () => input.current?.blur(),
        clear: () => setText(""),
        isFocused: () => !!input.current?.isFocused(),
      }) as unknown as GooglePlacesAutocompleteRef,
    [text],
  );
  return (
    <TextInput
      ref={input}
      value={text}
      placeholder={placeholder}
      placeholderTextColor={palette.subtle}
      onChangeText={(t) => {
        setText(t);
        onQuery(t);
      }}
      onFocus={() => {
        onFocus();
        onQuery("");
      }}
      selectTextOnFocus
      clearButtonMode="while-editing"
      returnKeyType="search"
      style={inputStyles(active).textInput}
    />
  );
}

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
  const [query, setQuery] = useState("");
  const [center, setCenter] = useState<LatLng>(FALLBACK_CENTER);

  const [wasVisible, setWasVisible] = useState(visible);
  if (visible !== wasVisible) {
    setWasVisible(visible);
    if (visible) setActive(initialField);
  }

  useEffect(() => {
    if (!visible || !DEMO_SEARCH) return;
    Location.getLastKnownPositionAsync()
      .then((p) => p && setCenter({ latitude: p.coords.latitude, longitude: p.coords.longitude }))
      .catch(() => {});
  }, [visible]);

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

  const placeholderFor = (field: Field) =>
    field === "pickup"
      ? serviceType === "ride"
        ? "Pickup location"
        : "Where should we collect it?"
      : serviceType === "ride"
        ? "Where to?"
        : "Where is it going?";

  const placesInput = (field: Field) =>
    DEMO_SEARCH ? (
      <DemoPlaceInput
        ref={field === "pickup" ? pickupRef : dropoffRef}
        placeholder={placeholderFor(field)}
        active={active === field}
        onFocus={() => setActive(field)}
        onQuery={setQuery}
      />
    ) : (
    <GooglePlacesAutocomplete
      ref={field === "pickup" ? pickupRef : dropoffRef}
      placeholder={placeholderFor(field)}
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

  const suggestions = DEMO_SEARCH ? searchMockPlaces(center, query) : [];

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose} presentationStyle="fullScreen">
      {/* Modals render outside the app root, so they need their own provider for insets. */}
      <SafeAreaProvider>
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
            {DEMO_SEARCH && (
              <>
                <Text className="mx-5 mb-1 mt-2 font-body-bold text-xs uppercase tracking-[1.2px] text-subtle">
                  {query ? "Results" : "Popular places"}
                </Text>
                {suggestions.map((p) => (
                  <Pressable
                    key={p.id}
                    onPress={() => commit(active, { address: p.address, coordinate: p.coordinate })}
                    className="mx-5 flex-row items-center border-b border-line py-3.5"
                  >
                    <View className="mr-3.5 h-10 w-10 items-center justify-center rounded-full bg-canvas">
                      <Ionicons name="location-outline" size={18} color={palette.ink} />
                    </View>
                    <View className="flex-1">
                      <Text numberOfLines={1} className="font-body-semibold text-[15px] text-ink">
                        {p.name}
                      </Text>
                      <Text numberOfLines={1} className="font-body text-xs text-muted">
                        {p.address.split(", ").slice(1).join(", ")}
                      </Text>
                    </View>
                  </Pressable>
                ))}
                {query.length > 0 && suggestions.length === 0 && (
                  <Text className="mx-5 py-4 font-body text-sm text-muted">No demo places match “{query}”.</Text>
                )}
              </>
            )}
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

            {DEMO_SEARCH && (
              <Text className="mx-5 mt-5 font-body text-xs leading-5 text-subtle">
                Demo places around you. Add EXPO_PUBLIC_GOOGLE_MAPS_API_KEY to .env for real address search.
              </Text>
            )}
          </ScrollView>
        </View>
      </SafeAreaView>
      </SafeAreaProvider>
    </Modal>
  );
};

export default PlaceSearch;
