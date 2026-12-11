import AuthScaffold from "@/components/auth/auth-scaffold";
import DemoNote from "@/components/auth/demo-note";
import Button from "@/components/ui/button";
import Input from "@/components/ui/input";
import { login, sendOtp } from "@/lib/actions/auth.actions";
import { getErrorMessage } from "@/lib/client";
import { useAuthStore } from "@/store/auth-store";
import { useUserType } from "@/store/use-user-type";
import { useRouter } from "expo-router";
import React, { useRef, useState } from "react";
import { Alert, Pressable, Text, type TextInputInstance, View } from "react-native";

export default function LoginScreen() {
  const router = useRouter();
  const intendedRole = useUserType((s) => s.intendedRole);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(false);
  const passwordRef = useRef<TextInputInstance>(null);

  const validate = () => {
    const e: Record<string, string> = {};
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) e.email = "Enter a valid email address";
    if (!password) e.password = "Enter your password";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const onSubmit = async () => {
    if (!validate()) return;
    try {
      setIsLoading(true);
      const response = await login({ email: email.trim().toLowerCase(), password });
      const { access, user } = response.data;
      const types = useUserType.getState();
      // Riders open in driver mode; anyone who chose "drive" heads to onboarding.
      types.setUserType(user.role === "rider" || intendedRole === "rider" ? "rider" : "customer");
      // Root layout routes to home or rider onboarding once auth is set.
      await useAuthStore.getState().loginSuccess(access, user);
    } catch (error) {
      const msg = getErrorMessage(error);
      if (/verif/i.test(msg)) {
        sendOtp({ email: email.trim() }).catch(() => {});
        router.push({ pathname: "/(auth)/verify", params: { flow: "register", email: email.trim() } });
        return;
      }
      Alert.alert("Couldn't sign in", msg);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthScaffold
      eyebrow={intendedRole === "rider" ? "Drive with ABK" : "Welcome back"}
      title="Sign in to your account"
      subtitle="Use the email and password you registered with."
      footer={
        <View>
          <Button title="Sign in" onPress={onSubmit} isLoading={isLoading} />
          <View className="mt-4 flex-row justify-center">
            <Text className="font-body text-sm text-muted">New to ABK Ride? </Text>
            <Pressable onPress={() => router.push("/(auth)/register")} hitSlop={8}>
              <Text className="font-body-bold text-sm text-brand">Create an account</Text>
            </Pressable>
          </View>
        </View>
      }
    >
      <Input
        label="Email"
        icon="mail-outline"
        placeholder="you@school.edu.ng"
        value={email}
        onChangeText={(t) => {
          setEmail(t);
          if (errors.email) setErrors((e) => ({ ...e, email: "" }));
        }}
        error={errors.email}
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        textContentType="emailAddress"
        returnKeyType="next"
        onSubmitEditing={() => passwordRef.current?.focus()}
      />
      <Input
        ref={passwordRef}
        label="Password"
        icon="lock-closed-outline"
        placeholder="Your password"
        value={password}
        onChangeText={(t) => {
          setPassword(t);
          if (errors.password) setErrors((e) => ({ ...e, password: "" }));
        }}
        error={errors.password}
        isPassword
        autoComplete="current-password"
        textContentType="password"
        returnKeyType="go"
        onSubmitEditing={onSubmit}
      />
      <Pressable
        onPress={() => router.push({ pathname: "/(auth)/forgot-password", params: { email } })}
        className="self-end py-1"
        hitSlop={8}
      >
        <Text className="font-body-bold text-sm text-ink">Forgot password?</Text>
      </Pressable>
      <DemoNote>
        Demo mode: any valid email and password signs you in. Use an email with “rider” in it (e.g.
        rider@abk.ng) for a ready-to-go driver account.
      </DemoNote>
    </AuthScaffold>
  );
}
