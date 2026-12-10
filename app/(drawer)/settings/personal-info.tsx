import Button from "@/components/ui/button";
import Container from "@/components/ui/container";
import Input from "@/components/ui/input";
import { Avatar } from "@/components/ui/primitives";
import ScreenHeader from "@/components/ui/screen-header";
import { palette } from "@/constants/theme";
import { getCurrentUser, updateProfile, updateProfileImage } from "@/lib/actions/auth.actions";
import { getErrorMessage } from "@/lib/client";
import { fullName } from "@/lib/order-helpers";
import { useAuthStore } from "@/store/auth-store";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import { ActivityIndicator, Alert, Pressable, Text, View } from "react-native";

export default function PersonalInfoScreen() {
  const router = useRouter();
  const { user, setUser } = useAuthStore();
  const [firstName, setFirstName] = useState(user?.first_name || "");
  const [lastName, setLastName] = useState(user?.last_name || "");
  const [phone, setPhone] = useState(user?.phone_number || "");
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);

  const refreshUser = () =>
    getCurrentUser()
      .then((r) => r?.data && setUser(r.data))
      .catch(() => {});

  const changePhoto = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) return Alert.alert("Permission needed", "Allow photo access in Settings to change your picture.");
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], allowsEditing: true, aspect: [1, 1], quality: 0.7 });
    if (result.canceled) return;
    try {
      setUploading(true);
      const uri = result.assets[0].uri;
      const name = uri.split("/").pop() || "profile.jpg";
      const ext = /\.(\w+)$/.exec(name)?.[1]?.toLowerCase() ?? "jpeg";
      const form = new FormData();
      form.append("file", { uri, name, type: `image/${ext === "jpg" ? "jpeg" : ext}` } as any);
      await updateProfileImage(form);
      await refreshUser();
    } catch (e) {
      Alert.alert("Couldn't update photo", getErrorMessage(e));
    } finally {
      setUploading(false);
    }
  };

  const save = async () => {
    if (!firstName.trim() || !lastName.trim()) return Alert.alert("Name required", "Enter your first and last name.");
    try {
      setLoading(true);
      await updateProfile({ first_name: firstName.trim(), last_name: lastName.trim(), phone_number: phone.trim() });
      await refreshUser();
      router.back();
    } catch (e) {
      Alert.alert("Couldn't save", getErrorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container contentContainerClassName="px-0" footer={<Button title="Save changes" onPress={save} isLoading={loading} />}>
      <ScreenHeader title="Personal information" />
      <View className="px-6">
        <View className="mb-6 mt-2 items-center">
          <Pressable onPress={changePhoto} accessibilityLabel="Change profile photo">
            <Avatar uri={user?.image?.url} name={fullName(user)} size={96} />
            <View className="absolute bottom-0 right-0 h-9 w-9 items-center justify-center rounded-full border-2 border-white bg-ink">
              {uploading ? <ActivityIndicator size="small" color="#fff" /> : <Ionicons name="camera" size={16} color="#fff" />}
            </View>
          </Pressable>
        </View>
        <View className="flex-row">
          <View className="mr-3 flex-1">
            <Input label="First name" value={firstName} onChangeText={setFirstName} autoComplete="given-name" />
          </View>
          <View className="flex-1">
            <Input label="Last name" value={lastName} onChangeText={setLastName} autoComplete="family-name" />
          </View>
        </View>
        <Input label="Phone number" icon="call-outline" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
        <Input label="Email" icon="mail-outline" value={user?.email || ""} editable={false} disabled hint="Contact support to change your email." />
        <Text className="mt-1 font-body text-xs" style={{ color: palette.subtle }}>
          Your name and photo are shown to riders and customers during trips.
        </Text>
      </View>
    </Container>
  );
}
