import AuthScaffold from "@/components/auth/auth-scaffold";
import Button from "@/components/ui/button";
import Input from "@/components/ui/input";
import Select from "@/components/ui/select";
import { palette } from "@/constants/theme";
import { useBankResolve } from "@/hooks/use-bank-resolve";
import { BANK_OPTIONS } from "@/lib/banks";
import {
  createRiderProfile,
  getMyRiderProfile,
  updateRiderProfile,
} from "@/lib/actions/riders.actions";
import { getErrorMessage } from "@/lib/client";
import { useRiderOnboarding } from "@/store/use-rider-onboarding";
import { Ionicons } from "@expo/vector-icons";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import React, { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Alert, Text, View } from "react-native";

const BANKS = BANK_OPTIONS;

export default function PersonalInfoScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data, updateData } = useRiderOnboarding();
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Existing profile (returning rider or second attempt) → prefill and PATCH.
  const existing = useQuery({
    queryKey: ["riderProfile"],
    queryFn: getMyRiderProfile,
    retry: false,
  });
  useEffect(() => {
    const p = existing.data;
    if (!p) return;
    updateData({
      profileCreated: true,
      nin: data.nin || p.nin || "",
      bankCode: data.bankCode || p.settlement_bank || "",
      accountNumber: data.accountNumber || p.account_number || "",
      licensePlate: data.licensePlate || p.plate_number || "",
      vehicleBrand: data.vehicleBrand || p.vehicle_brand || "",
      vehicleModel: data.vehicleModel || p.vehicle_model || "",
      vehicleColor: data.vehicleColor || p.vehicle_color || "",
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [existing.data]);

  const bankName = useMemo(() => BANKS.find((b) => b.value === data.bankCode)?.label ?? "", [data.bankCode]);

  const { state: resolveState, accountName } = useBankResolve(data.accountNumber, data.bankCode);

  const submit = async () => {
    const e: Record<string, string> = {};
    if (!/^\d{11}$/.test(data.nin)) e.nin = "NIN must be 11 digits";
    if (!data.bankCode) e.bank = "Select your bank";
    if (!/^\d{10}$/.test(data.accountNumber)) e.account = "Account number must be 10 digits";
    if (resolveState === "error") e.account = "We couldn't verify this account. Check the number and bank.";
    setErrors(e);
    if (Object.keys(e).length) return;

    try {
      setIsLoading(true);
      const vehicle_type = data.vehicleType === "bicycle" ? "motorcycle" : data.vehicleType;
      const payload = {
        vehicle_type,
        nin: data.nin,
        settlement_bank: data.bankCode,
        account_number: data.accountNumber,
      };
      if (data.profileCreated || existing.data) await updateRiderProfile(payload);
      else await createRiderProfile(payload);
      updateData({ profileCreated: true, settlementBank: bankName, accountName });
      queryClient.invalidateQueries({ queryKey: ["riderProfile"] });
      router.push("/rider/onboarding/vehicle-info");
    } catch (err) {
      Alert.alert("Couldn't save your details", getErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthScaffold
      step={{ step: 2, total: 3, label: "Identity & payout" }}
      title="Verify it's you"
      subtitle="We use your NIN to verify your identity, and pay your earnings into this account."
      footer={<Button title="Continue" iconRight="arrow-forward" onPress={submit} isLoading={isLoading} />}
    >
      <Input
        label="NIN"
        icon="id-card-outline"
        placeholder="11-digit NIN"
        value={data.nin}
        onChangeText={(t) => {
          updateData({ nin: t.replace(/\D/g, "").slice(0, 11) });
          setErrors((x) => ({ ...x, nin: "" }));
        }}
        error={errors.nin}
        keyboardType="number-pad"
        maxLength={11}
        hint="Dial *346# on your registered line to get your NIN."
      />

      <Text className="mb-3 mt-2 font-heading-bold text-[15px] text-ink">Payout account</Text>
      <Select
        label="Bank"
        icon="business-outline"
        placeholder="Select your bank"
        options={BANKS}
        value={data.bankCode}
        onSelect={(v) => {
          updateData({ bankCode: v });
          setErrors((x) => ({ ...x, bank: "" }));
        }}
        error={errors.bank}
        searchable
      />
      <Input
        label="Account number"
        icon="card-outline"
        placeholder="10-digit account number"
        value={data.accountNumber}
        onChangeText={(t) => {
          updateData({ accountNumber: t.replace(/\D/g, "").slice(0, 10) });
          setErrors((x) => ({ ...x, account: "" }));
        }}
        error={errors.account}
        keyboardType="number-pad"
        maxLength={10}
      />

      {resolveState !== "idle" && (
        <View
          className={`-mt-1 flex-row items-center rounded-2xl px-3.5 py-3 ${
            resolveState === "ok" ? "bg-brand-soft" : resolveState === "error" ? "bg-danger-soft" : "bg-canvas"
          }`}
        >
          {resolveState === "loading" ? (
            <ActivityIndicator size="small" color={palette.muted} />
          ) : (
            <Ionicons
              name={resolveState === "ok" ? "checkmark-circle" : resolveState === "error" ? "alert-circle" : "information-circle"}
              size={18}
              color={resolveState === "ok" ? palette.brandDeep : resolveState === "error" ? palette.danger : palette.muted}
            />
          )}
          <Text className="ml-2 flex-1 font-body-semibold text-[13px] text-ink">
            {resolveState === "loading"
              ? "Checking account…"
              : resolveState === "ok"
                ? accountName
                : resolveState === "error"
                  ? "Account not found for this bank"
                  : "Name lookup unavailable. We'll verify it during review."}
          </Text>
        </View>
      )}
    </AuthScaffold>
  );
}
