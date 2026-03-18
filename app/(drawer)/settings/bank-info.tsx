import Button from "@/components/ui/button";
import banksData from "@/constants/banks.json";
import { resolveBankAccount } from "@/lib/actions/payment.actions";
import {
  getMyRiderProfile,
  updateRiderProfile,
} from "@/lib/actions/riders.actions";
import { getErrorMessage } from "@/lib/client";
import { Ionicons } from "@expo/vector-icons";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Modal,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function BankInformationScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const { data: riderProfile, isLoading: isProfileLoading } = useQuery({
    queryKey: ["riderProfile"],
    queryFn: getMyRiderProfile,
  });

  const [accountName, setAccountName] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [settlementBank, setSettlementBank] = useState("");
  const [bankCode, setBankCode] = useState("");

  const [loading, setLoading] = useState(false);
  const [isResolving, setIsResolving] = useState(false);
  const [showBankModal, setShowBankModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    if (riderProfile) {
      setAccountNumber(riderProfile.account_number || "");
      setBankCode(riderProfile.settlement_bank || "");
      // Find bank name from code
      const bank = banksData.data.find(
        (b) => b.code === riderProfile.settlement_bank,
      );
      if (bank) {
        setSettlementBank(bank.name);
      }
    }
  }, [riderProfile]);

  // Auto-resolve account number
  useEffect(() => {
    if (accountNumber.length === 10 && bankCode) {
      const resolve = async () => {
        try {
          setIsResolving(true);
          const res = await resolveBankAccount(accountNumber, bankCode);
          if (res.status) {
            setAccountName(res.data.account_name);
          }
        } catch (error) {
          console.error("Account resolution failed:", error);
          setAccountName("");
        } finally {
          setIsResolving(false);
        }
      };
      resolve();
    } else {
      setAccountName("");
    }
  }, [accountNumber, bankCode]);

  const filteredBanks = React.useMemo(() => {
    return banksData.data.filter((bank) =>
      bank.name.toLowerCase().includes(searchQuery.toLowerCase()),
    );
  }, [searchQuery]);

  const handleSave = async () => {
    if (!accountNumber || !bankCode || !accountName) {
      Alert.alert("Error", "Please provide valid account details");
      return;
    }

    try {
      setLoading(true);
      await updateRiderProfile({
        settlement_bank: bankCode,
        account_number: accountNumber,
      });
      queryClient.invalidateQueries({ queryKey: ["riderProfile"] });
      Alert.alert("Success", "Bank information updated successfully");
      router.back();
    } catch (err: any) {
      Alert.alert("Error", getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  if (isProfileLoading) {
    return (
      <View className="flex-1 bg-white items-center justify-center">
        <ActivityIndicator color="#3DC75A" />
      </View>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-white" edges={["top"]}>
      {/* Header */}
      <View className="flex-row items-center px-6 py-4">
        <TouchableOpacity onPress={() => router.back()} className="p-1">
          <Ionicons name="chevron-back" size={28} color="black" />
        </TouchableOpacity>
        <Text className="flex-1 text-center text-xl font-heading-bold text-black mr-8">
          Bank Information
        </Text>
      </View>

      <ScrollView className="flex-1 px-6" showsVerticalScrollIndicator={false}>
        <View className="mt-8 gap-y-6">
          <View>
            <Text className="text-gray-500 font-body-bold mb-2 ml-1">
              Account Name
            </Text>
            <View className="h-16 border border-gray-200 rounded-2xl bg-gray-50 px-4 justify-center">
              <TextInput
                value={accountName || "Resolving..."}
                editable={false}
                className="text-lg font-body text-black"
              />
              {isResolving && (
                <View className="absolute right-4">
                  <ActivityIndicator size="small" color="#3DC75A" />
                </View>
              )}
            </View>
          </View>

          <View>
            <Text className="text-gray-500 font-body-bold mb-2 ml-1">
              Account No
            </Text>
            <View className="h-16 border border-gray-200 rounded-2xl bg-white px-4 justify-center">
              <TextInput
                value={accountNumber}
                onChangeText={setAccountNumber}
                placeholder="Enter Account Number"
                className="text-lg font-body text-black"
                keyboardType="numeric"
                maxLength={10}
                placeholderTextColor="#9CA3AF"
              />
            </View>
          </View>

          <View>
            <Text className="text-gray-500 font-body-bold mb-2 ml-1">
              Bank Name
            </Text>
            <TouchableOpacity
              onPress={() => setShowBankModal(true)}
              className="h-16 border border-gray-200 rounded-2xl bg-white px-4 flex-row items-center justify-between"
            >
              <Text
                className={`text-lg font-body ${settlementBank ? "text-black" : "text-gray-400"}`}
              >
                {settlementBank || "Select Bank"}
              </Text>
              <Ionicons name="chevron-down" size={22} color="#9CA3AF" />
            </TouchableOpacity>
          </View>

          <View className="mt-4">
            <Button
              title="Save"
              onPress={handleSave}
              isLoading={loading}
              className="bg-red-600 h-16 rounded-2xl"
              textStyle={{ fontFamily: "NunitoSans_700Bold", color: "white" }}
            />
          </View>
        </View>
      </ScrollView>

      {/* Bank Modal */}
      <Modal visible={showBankModal} animationType="slide">
        <SafeAreaView className="flex-1 bg-white">
          <View className="flex-row items-center px-6 py-4 border-b border-gray-100">
            <TouchableOpacity onPress={() => setShowBankModal(false)}>
              <Ionicons name="close" size={28} color="black" />
            </TouchableOpacity>
            <Text className="flex-1 text-center text-xl font-heading-bold">
              Select Bank
            </Text>
            <View className="w-8" />
          </View>

          <View className="px-6 py-4">
            <View className="h-12 border border-gray-200 rounded-xl px-4 flex-row items-center">
              <Ionicons
                name="search-outline"
                size={20}
                color="#9CA3AF"
                className="mr-2"
              />
              <TextInput
                placeholder="Search banks..."
                value={searchQuery}
                onChangeText={setSearchQuery}
                className="flex-1 h-full text-base font-body"
                autoFocus
              />
            </View>
          </View>

          <FlatList
            data={filteredBanks}
            keyExtractor={(item) => item.code}
            contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 40 }}
            renderItem={({ item }) => (
              <TouchableOpacity
                onPress={() => {
                  setSettlementBank(item.name);
                  setBankCode(item.code);
                  setShowBankModal(false);
                  setSearchQuery("");
                }}
                className="py-4 border-b border-gray-50"
              >
                <Text className="text-lg font-body text-black">
                  {item.name}
                </Text>
              </TouchableOpacity>
            )}
          />
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}
