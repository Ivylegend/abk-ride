import AuthScaffold from "@/components/auth/auth-scaffold";
import Button from "@/components/ui/button";
import Input from "@/components/ui/input";
import { VehicleSide } from "@/components/vehicles/vehicle-art";
import { palette } from "@/constants/theme";
import { updateRiderProfile, updateVehicleImage } from "@/lib/actions/riders.actions";
import { getErrorMessage } from "@/lib/client";
import { artForVehicleType, vehicleLabel } from "@/lib/vehicles";
import { useRiderOnboarding } from "@/store/use-rider-onboarding";
import { Ionicons } from "@expo/vector-icons";
import { useQueryClient } from "@tanstack/react-query";
import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import { ActionSheetIOS, Alert, Platform, Pressable, ScrollView, Text, View } from "react-native";

const COLORS = [
  { name: "Black", hex: "#111111" },
  { name: "White", hex: "#F5F5F5" },
  { name: "Silver", hex: "#BFC5C9" },
  { name: "Grey", hex: "#6B7280" },
  { name: "Red", hex: "#DC2626" },
  { name: "Blue", hex: "#2563EB" },
  { name: "Green", hex: "#16A34A" },
  { name: "Yellow", hex: "#EAB308" },
];

export default function VehicleInfoScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data, updateData } = useRiderOnboarding();
  const [photo, setPhoto] = useState<string | null>(data.vehiclePicture);
  const [photoDirty, setPhotoDirty] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(false);
  const art = artForVehicleType(data.vehicleType);
  const isCar = data.vehicleType === "car";

  const pick = async (source: "camera" | "library") => {
    const perm =
      source === "camera"
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      return Alert.alert("Permission needed", `Allow ${source === "camera" ? "camera" : "photo"} access in Settings to add a vehicle photo.`);
    }
    const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ["images"], allowsEditing: true, aspect: [4, 3], quality: 0.7 };
    const result = source === "camera" ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
    if (!result.canceled) {
      setPhoto(result.assets[0].uri);
      setPhotoDirty(true);
      setErrors((e) => ({ ...e, photo: "" }));
    }
  };

  const choosePhoto = () => {
    if (Platform.OS === "ios") {
      ActionSheetIOS.showActionSheetWithOptions(
        { options: ["Take photo", "Choose from library", "Cancel"], cancelButtonIndex: 2 },
        (i) => (i === 0 ? pick("camera") : i === 1 ? pick("library") : undefined),
      );
    } else {
      Alert.alert("Vehicle photo", undefined, [
        { text: "Take photo", onPress: () => pick("camera") },
        { text: "Choose from library", onPress: () => pick("library") },
        { text: "Cancel", style: "cancel" },
      ]);
    }
  };

  const submit = async () => {
    const e: Record<string, string> = {};
    if (!data.vehicleBrand.trim()) e.brand = "Required";
    if (!data.vehicleModel.trim()) e.model = "Required";
    if (!data.vehicleColor) e.color = "Pick a colour";
    if (data.licensePlate.replace(/\W/g, "").length < 5) e.plate = "Enter a valid plate number";
    if (!photo) e.photo = "Add a photo of your vehicle";
    setErrors(e);
    if (Object.keys(e).length) return;

    try {
      setIsLoading(true);
      await updateRiderProfile({
        plate_number: data.licensePlate.trim().toUpperCase(),
        vehicle_brand: data.vehicleBrand.trim(),
        vehicle_model: data.vehicleModel.trim(),
        vehicle_color: data.vehicleColor,
      });
      if (photo && photoDirty) {
        const filename = photo.split("/").pop() || "vehicle.jpg";
        const ext = /\.(\w+)$/.exec(filename)?.[1]?.toLowerCase() ?? "jpeg";
        const form = new FormData();
        form.append("file", {
          uri: photo,
          name: filename,
          type: `image/${ext === "jpg" ? "jpeg" : ext}`,
        } as any);
        await updateVehicleImage(form);
        updateData({ vehiclePicture: photo });
        setPhotoDirty(false);
      }
      queryClient.invalidateQueries({ queryKey: ["riderProfile"] });
      router.push("/rider/onboarding/reviewing");
    } catch (err) {
      Alert.alert("Couldn't save vehicle details", getErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthScaffold
      step={{ step: 3, total: 3, label: "Vehicle details" }}
      title={`Your ${vehicleLabel(data.vehicleType).toLowerCase()}`}
      subtitle="Customers see these details when you accept their request."
      footer={<Button title="Submit for review" onPress={submit} isLoading={isLoading} />}
    >
      <Pressable
        onPress={choosePhoto}
        accessibilityRole="button"
        accessibilityLabel="Add vehicle photo"
        style={{ borderColor: errors.photo ? palette.danger : palette.lineStrong }}
        className="mb-5 h-[180px] items-center justify-center overflow-hidden rounded-[22px] border border-dashed bg-canvas"
      >
        {photo ? (
          <>
            <Image source={photo} style={{ width: "100%", height: "100%" }} contentFit="cover" />
            <View className="absolute bottom-3 right-3 flex-row items-center rounded-full bg-ink/80 px-3 py-1.5">
              <Ionicons name="camera" size={14} color="#fff" />
              <Text className="ml-1.5 font-body-bold text-xs text-white">Retake</Text>
            </View>
          </>
        ) : (
          <>
            <View style={{ width: 120, height: 66, opacity: 0.35 }}>
              <VehicleSide art={art} />
            </View>
            <View className="mt-3 flex-row items-center">
              <Ionicons name="camera-outline" size={17} color={palette.ink} />
              <Text className="ml-1.5 font-body-bold text-sm text-ink">Add a photo of your vehicle</Text>
            </View>
            <Text className="mt-1 font-body text-xs text-muted">Side view with the plate visible</Text>
          </>
        )}
      </Pressable>
      {errors.photo ? <Text className="-mt-3 mb-4 font-body-medium text-xs text-danger">{errors.photo}</Text> : null}

      <View className="flex-row">
        <View className="mr-3 flex-1">
          <Input label="Make" placeholder={isCar ? "Toyota" : data.vehicleType === "tricycle" ? "Bajaj" : "Honda"} value={data.vehicleBrand} onChangeText={(t) => updateData({ vehicleBrand: t })} error={errors.brand} autoCapitalize="words" />
        </View>
        <View className="flex-1">
          <Input label="Model" placeholder={isCar ? "Corolla" : data.vehicleType === "tricycle" ? "RE" : "Ace 125"} value={data.vehicleModel} onChangeText={(t) => updateData({ vehicleModel: t })} error={errors.model} autoCapitalize="words" />
        </View>
      </View>
      <Input
        label="Plate number"
        icon="reader-outline"
        placeholder="ABC-123XY"
        value={data.licensePlate}
        onChangeText={(t) => updateData({ licensePlate: t.toUpperCase() })}
        error={errors.plate}
        autoCapitalize="characters"
        autoCorrect={false}
      />

      <Text className="mb-2 font-body-semibold text-[13px] text-muted">Colour</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} className="-mx-1 mb-1">
        {COLORS.map((c) => {
          const active = data.vehicleColor === c.name;
          return (
            <Pressable
              key={c.name}
              onPress={() => {
                updateData({ vehicleColor: c.name });
                setErrors((e) => ({ ...e, color: "" }));
              }}
              accessibilityLabel={c.name}
              style={{ borderColor: active ? palette.ink : palette.line, borderWidth: active ? 2 : 1 }}
              className="mx-1 flex-row items-center rounded-full py-1.5 pl-1.5 pr-3"
            >
              <View style={{ backgroundColor: c.hex }} className="mr-2 h-6 w-6 rounded-full border border-line" />
              <Text className="font-body-semibold text-[13px] text-ink">{c.name}</Text>
            </Pressable>
          );
        })}
      </ScrollView>
      {errors.color ? <Text className="mt-1.5 font-body-medium text-xs text-danger">{errors.color}</Text> : null}
    </AuthScaffold>
  );
}
