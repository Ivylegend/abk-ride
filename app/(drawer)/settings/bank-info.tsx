import Button from "@/components/ui/button";
import Container from "@/components/ui/container";
import Input from "@/components/ui/input";
import ScreenHeader from "@/components/ui/screen-header";
import Select from "@/components/ui/select";
import { palette } from "@/constants/theme";
import { useBankResolve } from "@/hooks/use-bank-resolve";
import { getMyRiderProfile, updateRiderProfile } from "@/lib/actions/riders.actions";
import { BANK_OPTIONS } from "@/lib/banks";
import { getErrorMessage } from "@/lib/client";
import { Ionicons } from "@expo/vector-icons";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import { ActivityIndicator, Alert, Text, View } from "react-native";

export default function BankInformationScreen() {
  const { data: profile, isLoading } = useQuery({ queryKey: ["riderProfile"], queryFn: getMyRiderProfile });
  if (isLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-surface">
        <ActivityIndicator color={palette.brand} />
      </View>
    );
  }
  // Keyed so the form's initial values come from the loaded profile.
  return <BankForm key={profile?.id ?? "new"} initialBank={profile?.settlement_bank ?? ""} initialAccount={profile?.account_number ?? ""} />;
}

function BankForm({ initialBank, initialAccount }: { initialBank: string; initialAccount: string }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [bankCode, setBankCode] = useState(initialBank);
  const [accountNumber, setAccountNumber] = useState(initialAccount);
  const [loading, setLoading] = useState(false);
  const { state, accountName } = useBankResolve(accountNumber, bankCode);
  const resolving = state === "loading";
  const lookupUnavailable = state === "unavailable";

  const save = async () => {
    if (!bankCode || accountNumber.length !== 10) return Alert.alert("Check details", "Select a bank and enter a 10-digit account number.");
    if (!accountName && !lookupUnavailable) return Alert.alert("Account not verified", "We couldn't confirm this account name.");
    try {
      setLoading(true);
      await updateRiderProfile({ settlement_bank: bankCode, account_number: accountNumber });
      queryClient.invalidateQueries({ queryKey: ["riderProfile"] });
      router.back();
    } catch (e) {
      Alert.alert("Couldn't save", getErrorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container contentContainerClassName="px-0" footer={<Button title="Save payout account" onPress={save} isLoading={loading} />}>
      <ScreenHeader title="Payout account" subtitle="Where your earnings are paid" />
      <View className="px-6 pt-2">
        <Select label="Bank" icon="business-outline" placeholder="Select your bank" options={BANK_OPTIONS} value={bankCode} onSelect={setBankCode} searchable />
        <Input
          label="Account number"
          icon="card-outline"
          value={accountNumber}
          onChangeText={(t) => setAccountNumber(t.replace(/\D/g, "").slice(0, 10))}
          keyboardType="number-pad"
          maxLength={10}
        />
        {(resolving || accountName || lookupUnavailable) && accountNumber.length === 10 ? (
          <View className={`flex-row items-center rounded-2xl px-3.5 py-3 ${accountName ? "bg-brand-soft" : "bg-canvas"}`}>
            {resolving ? (
              <ActivityIndicator size="small" color={palette.muted} />
            ) : (
              <Ionicons name={accountName ? "checkmark-circle" : "information-circle"} size={18} color={accountName ? palette.brandDeep : palette.muted} />
            )}
            <Text className="ml-2 flex-1 font-body-semibold text-[13px] text-ink">
              {resolving ? "Checking account…" : accountName || "Name lookup unavailable right now."}
            </Text>
          </View>
        ) : null}
      </View>
    </Container>
  );
}
