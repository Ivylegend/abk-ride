import AuthScaffold from "@/components/auth/auth-scaffold";
import RolePicker from "@/components/auth/role-picker";
import Button from "@/components/ui/button";
import Input from "@/components/ui/input";
import Select from "@/components/ui/select";
import { register } from "@/lib/actions/auth.actions";
import { getErrorMessage } from "@/lib/client";
import { useUserType } from "@/store/use-user-type";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import { Alert, Pressable, Text, View } from "react-native";

const NIGERIAN_STATES = [
  { label: "Abia", value: "Abia" },
  { label: "Adamawa", value: "Adamawa" },
  { label: "Akwa Ibom", value: "Akwa Ibom" },
  { label: "Anambra", value: "Anambra" },
  { label: "Bauchi", value: "Bauchi" },
  { label: "Bayelsa", value: "Bayelsa" },
  { label: "Benue", value: "Benue" },
  { label: "Borno", value: "Borno" },
  { label: "Cross River", value: "Cross River" },
  { label: "Delta", value: "Delta" },
  { label: "Ebonyi", value: "Ebonyi" },
  { label: "Edo", value: "Edo" },
  { label: "Ekiti", value: "Ekiti" },
  { label: "Enugu", value: "Enugu" },
  { label: "Gombe", value: "Gombe" },
  { label: "Imo", value: "Imo" },
  { label: "Jigawa", value: "Jigawa" },
  { label: "Kaduna", value: "Kaduna" },
  { label: "Kano", value: "Kano" },
  { label: "Katsina", value: "Katsina" },
  { label: "Kebbi", value: "Kebbi" },
  { label: "Kogi", value: "Kogi" },
  { label: "Kwara", value: "Kwara" },
  { label: "Lagos", value: "Lagos" },
  { label: "Nasarawa", value: "Nasarawa" },
  { label: "Niger", value: "Niger" },
  { label: "Ogun", value: "Ogun" },
  { label: "Ondo", value: "Ondo" },
  { label: "Osun", value: "Osun" },
  { label: "Oyo", value: "Oyo" },
  { label: "Plateau", value: "Plateau" },
  { label: "Rivers", value: "Rivers" },
  { label: "Sokoto", value: "Sokoto" },
  { label: "Taraba", value: "Taraba" },
  { label: "Yobe", value: "Yobe" },
  { label: "Zamfara", value: "Zamfara" },
  { label: "FCT - Abuja", value: "FCT" },
];

const strength = (p: string) =>
  [p.length >= 8, /[A-Z]/.test(p), /[0-9]/.test(p), /[^A-Za-z0-9]/.test(p)].filter(Boolean).length;

export default function RegisterScreen() {
  const router = useRouter();
  const intendedRole = useUserType((s) => s.intendedRole);
  const setIntendedRole = useUserType((s) => s.setIntendedRole);
  const role = intendedRole ?? "customer";
  const [form, setForm] = useState({
    first_name: "",
    last_name: "",
    email: "",
    phone_number: "",
    state: "",
    password: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(false);

  const set = (k: keyof typeof form) => (v: string) => {
    setForm((f) => ({ ...f, [k]: v }));
    if (errors[k]) setErrors((e) => ({ ...e, [k]: "" }));
  };

  const validate = () => {
    const e: Record<string, string> = {};
    if (!form.first_name.trim()) e.first_name = "Required";
    if (!form.last_name.trim()) e.last_name = "Required";
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) e.email = "Enter a valid email address";
    const digits = form.phone_number.replace(/\D/g, "");
    if (!/^(0\d{10}|234\d{10})$/.test(digits)) e.phone_number = "Enter a valid Nigerian number, e.g. 0803 123 4567";
    if (!form.state) e.state = "Select your state";
    if (form.password.length < 8) e.password = "Use at least 8 characters";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const onSubmit = async () => {
    if (!validate()) return;
    try {
      setIsLoading(true);
      const email = form.email.trim().toLowerCase();
      await register({
        first_name: form.first_name.trim(),
        last_name: form.last_name.trim(),
        email,
        phone_number: form.phone_number.replace(/\s/g, ""),
        state: form.state,
        password: form.password,
      });
      router.push({ pathname: "/(auth)/verify", params: { flow: "register", email } });
    } catch (error) {
      Alert.alert("Couldn't create account", getErrorMessage(error));
    } finally {
      setIsLoading(false);
    }
  };

  const score = strength(form.password);

  return (
    <AuthScaffold
      eyebrow={intendedRole === "rider" ? "Step 1 · Your account" : "Get started"}
      title={intendedRole === "rider" ? "Create your rider account" : "Create your account"}
      subtitle={
        intendedRole === "rider"
          ? "First your personal account. Next you'll add your vehicle and bank details."
          : "Book rides and send packages around campus in minutes."
      }
      footer={
        <View>
          <Button title="Create account" onPress={onSubmit} isLoading={isLoading} />
          <View className="mt-4 flex-row justify-center">
            <Text className="font-body text-sm text-muted">Already have an account? </Text>
            <Pressable onPress={() => router.replace("/(auth)/login")} hitSlop={8}>
              <Text className="font-body-bold text-sm text-brand">Sign in</Text>
            </Pressable>
          </View>
        </View>
      }
    >
      <Text className="mb-2 font-body-semibold text-sm text-ink-2">I want to</Text>
      <RolePicker value={role} onChange={setIntendedRole} />
      <View className="flex-row">
        <View className="mr-3 flex-1">
          <Input label="First name" placeholder="Ada" value={form.first_name} onChangeText={set("first_name")} error={errors.first_name} autoComplete="given-name" textContentType="givenName" />
        </View>
        <View className="flex-1">
          <Input label="Last name" placeholder="Okafor" value={form.last_name} onChangeText={set("last_name")} error={errors.last_name} autoComplete="family-name" textContentType="familyName" />
        </View>
      </View>
      <Input label="Email" icon="mail-outline" placeholder="you@school.edu.ng" value={form.email} onChangeText={set("email")} error={errors.email} keyboardType="email-address" autoCapitalize="none" autoComplete="email" textContentType="emailAddress" />
      <Input label="Phone number" icon="call-outline" placeholder="0803 123 4567" value={form.phone_number} onChangeText={set("phone_number")} error={errors.phone_number} keyboardType="phone-pad" autoComplete="tel" textContentType="telephoneNumber" />
      <Select label="State" placeholder="Select your state" icon="map-outline" value={form.state} options={NIGERIAN_STATES} onSelect={set("state")} error={errors.state} searchable />
      <Input label="Password" icon="lock-closed-outline" placeholder="At least 8 characters" value={form.password} onChangeText={set("password")} error={errors.password} isPassword autoComplete="new-password" textContentType="newPassword" />
      {form.password.length > 0 && (
        <View className="-mt-2 mb-2 flex-row items-center">
          {[0, 1, 2, 3].map((i) => (
            <View key={i} className={`mr-1 h-1 flex-1 rounded-full ${i < score ? (score >= 3 ? "bg-brand" : "bg-amber") : "bg-line"}`} />
          ))}
          <Text className="ml-2 font-body text-xs text-muted">{["Weak", "Weak", "Fair", "Good", "Strong"][score]}</Text>
        </View>
      )}
      <Text className="mt-3 font-body text-xs leading-5 text-muted">
        By creating an account you agree to ABK Ride’s Terms of Service and Privacy Policy.
      </Text>
    </AuthScaffold>
  );
}
