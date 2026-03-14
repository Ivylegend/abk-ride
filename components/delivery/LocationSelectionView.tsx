import { useDeliveryStore } from "@/store/use-delivery-store";
import { Ionicons } from "@expo/vector-icons";
import * as Location from "expo-location";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import {
  GooglePlacesAutocomplete,
  GooglePlacesAutocompleteRef,
} from "react-native-google-places-autocomplete";
import Animated, { FadeIn, FadeOut } from "react-native-reanimated";
import { EdgeInsets } from "react-native-safe-area-context";

const GOOGLE_MAPS_API_KEY = process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY;

interface LocationSelectionViewProps {
  insets: EdgeInsets;
  pickup: string;
  setPickup: (val: string) => void;
  dropoff: string;
  setDropoff: (val: string) => void;
  activeInput: "pickup" | "dropoff";
  onCollapse: () => void;
  onSelectLocation: (name: string, lat?: number, lng?: number) => void;
}

const LocationSelectionView = ({
  insets,
  pickup,
  setPickup,
  dropoff,
  setDropoff,
  activeInput,
  onCollapse,
  onSelectLocation,
}: LocationSelectionViewProps) => {
  const [isDetecting, setIsDetecting] = useState(false);
  const { recentLocations, addRecentLocation } = useDeliveryStore();
  const pickupRef = React.useRef<GooglePlacesAutocompleteRef>(null);
  const dropoffRef = React.useRef<GooglePlacesAutocompleteRef>(null);

  // Sync refs with props for programmatic changes (like "Current Location" or "Recent")
  React.useEffect(() => {
    if (pickupRef.current && pickup !== pickupRef.current.getAddressText()) {
      pickupRef.current.setAddressText(pickup);
    }
  }, [pickup]);

  React.useEffect(() => {
    if (dropoffRef.current && dropoff !== dropoffRef.current.getAddressText()) {
      dropoffRef.current.setAddressText(dropoff);
    }
  }, [dropoff]);

  const handleUseCurrentLocation = async () => {
    try {
      setIsDetecting(true);
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        Alert.alert("Permission Denied", "Location permission is required.");
        return;
      }

      const location = await Location.getCurrentPositionAsync({});
      const { latitude, longitude } = location.coords;

      // Reverse geocode to get a readable address
      const res = await Location.reverseGeocodeAsync({
        latitude,
        longitude,
      });

      let address = "Current Location";
      if (res.length > 0) {
        const item = res[0];
        address =
          item.street ||
          item.name ||
          item.formattedAddress ||
          "Current Location";
        if (item.city) address += `, ${item.city}`;
      }

      onSelectLocation(address, latitude, longitude);
    } catch {
      Alert.alert("Error", "Could not fetch current location.");
    } finally {
      setIsDetecting(false);
    }
  };

  return (
    <Animated.View
      entering={FadeIn}
      exiting={FadeOut}
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: "white",
        zIndex: 1000,
        paddingTop: insets.top,
      }}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={{ flex: 1 }}
      >
        <View className="flex-row items-center justify-between px-6 py-4">
          <TouchableOpacity onPress={onCollapse} className="p-1">
            <Ionicons name="close" size={30} color="black" />
          </TouchableOpacity>
          <Text className="text-xl font-heading-bold text-black flex-1 text-center mr-8">
            Courier Delivery
          </Text>
        </View>

        <View className="px-6 mt-4">
          <View className="flex-row">
            <View className="items-center mr-4 pt-4">
              <View className="h-5 w-5 rounded-full bg-blue-700 border-4 border-blue-200" />
              <View className="w-[1px] h-16 border-l-2 border-dotted border-black my-1" />
              <View className="h-5 w-5 rounded-full bg-oliveGreen border-4 border-green-100" />
            </View>

            <View className="flex-1">
              <View className="mb-4 z-50">
                <View className="border border-[#D9D9D999] rounded-xl bg-white">
                  <GooglePlacesAutocomplete
                    ref={pickupRef}
                    placeholder="Pick Up location"
                    onPress={(data, details = null) => {
                      const lat = details?.geometry.location.lat;
                      const lng = details?.geometry.location.lng;
                      setPickup(data.description);
                      if (lat && lng) {
                        addRecentLocation(data.description, lat, lng);
                        onSelectLocation(data.description, lat, lng);
                      }
                    }}
                    query={{
                      key: GOOGLE_MAPS_API_KEY,
                      language: "en",
                      components: "country:ng",
                    }}
                    fetchDetails={true}
                    textInputProps={{
                      onChangeText: setPickup,
                      placeholderTextColor: "#9CA3AF",
                      autoFocus: activeInput === "pickup",
                      className: "font-body text-black text-base h-14 px-4",
                    }}
                    styles={{
                      container: { flex: 0 },
                      textInputContainer: {
                        backgroundColor: "transparent",
                        borderTopWidth: 0,
                        borderBottomWidth: 0,
                        height: 56,
                      },
                      textInput: {
                        height: 56,
                        backgroundColor: "transparent",
                        color: "black",
                        fontSize: 16,
                        paddingLeft: 16,
                      },
                      listView: {
                        position: "absolute",
                        top: 56,
                        left: 0,
                        right: 0,
                        backgroundColor: "white",
                        zIndex: 1000,
                        elevation: 5,
                        borderRadius: 12,
                        borderWidth: 1,
                        borderColor: "#EEE",
                        maxHeight: 250,
                      },
                    }}
                    enablePoweredByContainer={false}
                    keyboardShouldPersistTaps="handled"
                  />
                </View>
                <TouchableOpacity
                  onPress={handleUseCurrentLocation}
                  disabled={isDetecting}
                  className="flex-row items-center mt-2 self-end mr-2"
                >
                  {isDetecting ? (
                    <ActivityIndicator size="small" color="#0000FF" />
                  ) : (
                    <>
                      <Ionicons name="location" size={18} color="#0000FF" />
                      <Text className="text-blue-700 text-sm font-body-bold ml-1">
                        Current location
                      </Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>
              <View className="z-40">
                <View className="border border-[#D9D9D999] rounded-xl bg-white">
                  <GooglePlacesAutocomplete
                    ref={dropoffRef}
                    placeholder="Drop Off"
                    onPress={(data, details = null) => {
                      const lat = details?.geometry.location.lat;
                      const lng = details?.geometry.location.lng;
                      setDropoff(data.description);
                      if (lat && lng) {
                        addRecentLocation(data.description, lat, lng);
                        onSelectLocation(data.description, lat, lng);
                      }
                    }}
                    query={{
                      key: GOOGLE_MAPS_API_KEY,
                      language: "en",
                      components: "country:ng",
                    }}
                    fetchDetails={true}
                    textInputProps={{
                      onChangeText: setDropoff,
                      placeholderTextColor: "#9CA3AF",
                      autoFocus: activeInput === "dropoff",
                      className: "font-body text-black text-base h-14 px-4",
                    }}
                    styles={{
                      container: { flex: 0 },
                      textInputContainer: {
                        backgroundColor: "transparent",
                        borderTopWidth: 0,
                        borderBottomWidth: 0,
                        height: 56,
                      },
                      textInput: {
                        height: 56,
                        backgroundColor: "transparent",
                        color: "black",
                        fontSize: 16,
                        paddingLeft: 16,
                      },
                      listView: {
                        position: "absolute",
                        top: 56,
                        left: 0,
                        right: 0,
                        backgroundColor: "white",
                        zIndex: 1000,
                        elevation: 5,
                        borderRadius: 12,
                        borderWidth: 1,
                        borderColor: "#EEE",
                        maxHeight: 250,
                      },
                    }}
                    enablePoweredByContainer={false}
                    keyboardShouldPersistTaps="handled"
                  />
                </View>
              </View>
            </View>
          </View>
        </View>

        <View className="h-[1px] bg-gray-100 mt-8 mx-6" />

        <ScrollView className="flex-1 px-6" keyboardShouldPersistTaps="handled">
          {recentLocations.map((loc) => (
            <TouchableOpacity
              key={loc.id}
              onPress={() => onSelectLocation(loc.name, loc.lat, loc.lng)}
              className="flex-row items-center py-5 border-b border-gray-50"
            >
              <View className="w-12">
                <Ionicons name="time-outline" size={26} color="#9CA3AF" />
              </View>
              <View className="flex-1">
                <Text className="text-base font-body-semibold text-black">
                  {loc.name}
                </Text>
                <Text className="text-sm font-body text-gray-400">
                  {loc.area}
                </Text>
              </View>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </KeyboardAvoidingView>
    </Animated.View>
  );
};

export default LocationSelectionView;
