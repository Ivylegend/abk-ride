import Button from "@/components/ui/button";
import Container from "@/components/ui/container";
import Input from "@/components/ui/input";
import banksData from "@/constants/banks.json";
import { resolveBankAccount } from "@/lib/actions/payment.actions";
import {
  createRiderProfile,
  updateRiderProfile,
  VehicleType,
} from "@/lib/actions/riders.actions";
import { getErrorMessage } from "@/lib/client";
import { useAuthStore } from "@/store/auth-store";
import { useRiderOnboarding } from "@/store/use-rider-onboarding";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const vehicleTypes: { label: string; value: VehicleType }[] = [
  { label: "Motorcycle", value: "motorcycle" },
  { label: "Bicycle", value: "bicycle" },
];

export default function PersonalInfoScreen() {
  const router = useRouter();
  const { user } = useAuthStore();
  const { data, updateData } = useRiderOnboarding();
  const [isLoading, setIsLoading] = useState(false);
  const [isResolving, setIsResolving] = useState(false);
  const [showBankModal, setShowBankModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [bankPage, setBankPage] = useState(1);
  const BANKS_PER_PAGE = 50;

  const filteredBanks = React.useMemo(() => {
    return banksData.data.filter((bank) =>
      bank.name.toLowerCase().includes(searchQuery.toLowerCase()),
    );
  }, [searchQuery]);

  const displayedBanks = React.useMemo(() => {
    return filteredBanks.slice(0, bankPage * BANKS_PER_PAGE);
  }, [filteredBanks, bankPage]);

  // Reset page when search query changes
  useEffect(() => {
    setBankPage(1);
  }, [searchQuery]);

  const loadMoreBanks = () => {
    if (displayedBanks.length < filteredBanks.length) {
      setBankPage((prev) => prev + 1);
    }
  };

  const isFormValid =
    data.nin.trim() !== "" &&
    data.settlementBank.trim() !== "" &&
    data.accountNumber.length === 10;
  // &&data.accountName !== "";

  // Auto-resolve account number
  useEffect(() => {
    if (data.accountNumber.length === 10 && data.bankCode) {
      const resolve = async () => {
        try {
          setIsResolving(true);
          const res = await resolveBankAccount(
            data.accountNumber,
            data.bankCode,
          );
          if (res.status) {
            updateData({ accountName: res.data.account_name });
          }
        } catch (error) {
          console.error("Account resolution failed:", error);
          const message = getErrorMessage(error);
          updateData({ accountName: "" });
          Alert.alert(
            "Error",
            typeof message === "string"
              ? message
              : "Could not resolve account name. Check details.",
          );
        } finally {
          setIsResolving(false);
        }
      };
      resolve();
    } else {
      updateData({ accountName: "" });
    }
  }, [data.accountNumber, data.bankCode, updateData]);

  const handleSubmit = async () => {
    if (!isFormValid) {
      Alert.alert(
        "Error",
        "Please complete the form and validate your account.",
      );
      return;
    }

    try {
      setIsLoading(true);

      const profileData = {
        vehicle_type: data.vehicleType,
        nin: data.nin,
        settlement_bank: data.bankCode,
        account_number: data.accountNumber,
      };

      if (user?.role === "rider") {
        await updateRiderProfile(profileData);
      } else {
        await createRiderProfile(profileData);
      }

      router.push("/rider/onboarding/vehicle-info");
    } catch (error) {
      const message = getErrorMessage(error);
      Alert.alert(
        "Error",
        typeof message === "string" ? message : "Something went wrong.",
      );
      console.log(error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Container contentContainerClassName="py-0">
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        className="flex-1"
      >
        <View className="py-4">
          <TouchableOpacity onPress={() => router.back()} className="mb-6">
            <Ionicons name="chevron-back" size={24} color="black" />
          </TouchableOpacity>
          <Text
            className="mb-2 text-xl font-heading-bold text-gray-900"
            style={{ fontFamily: "NunitoSans_700Bold", fontSize: 20 }}
          >
            Become a Rider
          </Text>
          <Text className="mb-8 text-sm font-body text-gray-500">
            Fill in your details to create your rider profile
          </Text>
          {/* Vehicle Type Selector */}
          <View className="mb-6">
            <Text className="text-sm font-body-semibold text-gray-700 mb-3">
              Vehicle Type
            </Text>
            <View className="flex-row">
              {vehicleTypes.map((type) => (
                <TouchableOpacity
                  key={type.value}
                  onPress={() => updateData({ vehicleType: type.value })}
                  className={`flex-1 h-14 rounded-xl items-center justify-center mr-3 border ${
                    data.vehicleType === type.value
                      ? "bg-primary border-primary"
                      : "bg-gray-50 border-gray-200"
                  }`}
                >
                  <Text
                    className={`font-heading-bold text-base ${
                      data.vehicleType === type.value
                        ? "text-white"
                        : "text-gray-600"
                    }`}
                  >
                    {type.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
          {/* NIN */}
          <Input
            label="NIN Number"
            placeholder="Enter your NIN Number"
            value={data.nin}
            onChangeText={(val) => updateData({ nin: val })}
            keyboardType="numeric"
          />
          {/* Bank Selection */}
          <Text className="text-sm font-body-semibold text-gray-700 mb-1">
            Settlement Bank
          </Text>
          <TouchableOpacity
            onPress={() => setShowBankModal(true)}
            className="h-14 bg-gray-50 border border-gray-200 rounded-xl px-4 flex-row items-center justify-between mb-4"
          >
            <Text
              className={`text-base font-body ${
                data.settlementBank ? "text-gray-900" : "text-gray-400"
              }`}
            >
              {data.settlementBank || "Select Bank"}
            </Text>
            <Ionicons name="chevron-down" size={20} color="#9CA3AF" />
          </TouchableOpacity>
          {/* Account Number */}
          <View>
            <Input
              label="Account Number"
              placeholder="Enter your account number"
              value={data.accountNumber}
              onChangeText={(val) => updateData({ accountNumber: val })}
              keyboardType="numeric"
              maxLength={10}
            />
            {isResolving && (
              <View className="absolute right-4 top-10">
                <ActivityIndicator size="small" color="#D80606" />
              </View>
            )}
          </View>
          {/* Account Name */}
          {data.accountName !== "" && (
            <View className="bg-green-50 p-4 rounded-xl mb-4 border border-green-100">
              <Text className="text-xs text-green-600 font-body-semibold uppercase mb-1">
                Account Name
              </Text>
              <Text className="text-base font-heading-bold text-green-700">
                {data.accountName}
              </Text>
            </View>
          )}
          <View className="mt-8">
            <Button
              title="Create Rider Profile"
              onPress={handleSubmit}
              isLoading={isLoading}
              disabled={!isFormValid || isLoading}
              className={isFormValid ? "bg-primary" : "bg-gray-200"}
              textStyle={{
                fontSize: 16,
                fontFamily: "NunitoSans_700Bold",
                color: isFormValid ? "white" : "#9CA3AF",
              }}
            />
          </View>
        </View>
      </KeyboardAvoidingView>
      {/* Bank Modal */}
      <Modal visible={showBankModal} animationType="slide">
        <SafeAreaView className="flex-1 bg-white pt-0">
          <KeyboardAvoidingView
            behavior={Platform.OS === "ios" ? "padding" : "height"}
            className="flex-1"
          >
            <View className="flex-row items-center px-6 mb-6">
              <TouchableOpacity onPress={() => setShowBankModal(false)}>
                <Ionicons name="close" size={28} color="black" />
              </TouchableOpacity>
              <Text className="flex-1 text-center text-xl font-heading-bold">
                Select Bank
              </Text>
            </View>

            <View className="px-6 mb-4">
              <Input
                placeholder="Search banks..."
                value={searchQuery}
                onChangeText={setSearchQuery}
                autoFocus
              />
            </View>

            <FlatList
              data={displayedBanks}
              keyExtractor={(item) => `${item.id}-${item.code}-${item.slug}`}
              contentContainerStyle={{
                paddingHorizontal: 24,
                paddingBottom: 40,
              }}
              onEndReached={loadMoreBanks}
              onEndReachedThreshold={0.5}
              renderItem={({ item }) => (
                <TouchableOpacity
                  onPress={() => {
                    updateData({
                      settlementBank: item.name,
                      bankCode: item.code,
                    });
                    setShowBankModal(false);
                    setSearchQuery("");
                  }}
                  className="py-4 border-b border-gray-100"
                >
                  <Text className="text-base font-body text-gray-900">
                    {item.name}
                  </Text>
                </TouchableOpacity>
              )}
            />
          </KeyboardAvoidingView>
        </SafeAreaView>
      </Modal>
    </Container>
  );
}
