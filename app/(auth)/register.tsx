import Button from "@/components/ui/button";
import Container from "@/components/ui/container";
import Input from "@/components/ui/input";
import Select from "@/components/ui/select";
import { register } from "@/lib/actions/auth.actions";
import { getErrorMessage } from "@/lib/client";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import { Alert, Text, TouchableOpacity, View } from "react-native";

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

export default function RegisterScreen() {
  const router = useRouter();

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/splash");
    }
  };

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [state, setState] = useState("");
  const [password, setPassword] = useState("");

  const [errors, setErrors] = useState<{ [key: string]: string }>({});
  const [isLoading, setIsLoading] = useState(false);

  const validate = () => {
    const newErrors: { [key: string]: string } = {};
    if (!firstName.trim()) newErrors.firstName = "First Name is required";
    if (!lastName.trim()) newErrors.lastName = "Last Name is required";
    if (!phone.trim()) newErrors.phone = "Phone Number is required";
    if (!email.trim()) newErrors.email = "Email Address is required";
    else if (!/^\S+@\S+\.\S+$/.test(email))
      newErrors.email = "Please enter a valid email address";
    if (!state) newErrors.state = "State is required";

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const onSubmit = async () => {
    if (!validate()) return;

    try {
      setIsLoading(true);
      await register({
        first_name: firstName,
        last_name: lastName,
        phone_number: phone,
        email,
        state,
        password,
      });

      router.push({
        pathname: "/(auth)/verify",
        params: { flow: "register", email },
      });
    } catch (error) {
      const errorMessage = getErrorMessage(error);
      Alert.alert("Registration Failed", errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Container contentContainerClassName="py-4">
      <TouchableOpacity onPress={handleBack} className="mb-6">
        <Ionicons name="chevron-back" size={24} color="black" />
      </TouchableOpacity>

      <Text
        className="mb-8 text-xl font-heading-bold text-gray-900"
        style={{ fontFamily: "NunitoSans_700Bold", fontSize: 20 }}
      >
        Create Account
      </Text>

      <View>
        <Input
          label="First Name"
          placeholder="Enter your first name"
          value={firstName}
          onChangeText={(val) => {
            setFirstName(val);
            if (errors.firstName)
              setErrors((prev) => ({ ...prev, firstName: "" }));
          }}
          error={errors.firstName}
        />
        <Input
          label="Last Name"
          placeholder="Enter your last name"
          value={lastName}
          onChangeText={(val) => {
            setLastName(val);
            if (errors.lastName)
              setErrors((prev) => ({ ...prev, lastName: "" }));
          }}
          error={errors.lastName}
        />
        <Input
          label="Phone Number"
          placeholder="Enter your phone number"
          keyboardType="phone-pad"
          value={phone}
          onChangeText={(val) => {
            setPhone(val);
            if (errors.phone) setErrors((prev) => ({ ...prev, phone: "" }));
          }}
          error={errors.phone}
        />
        <Input
          label="Email Address"
          placeholder="Enter your email address"
          keyboardType="email-address"
          autoCapitalize="none"
          value={email}
          onChangeText={(val) => {
            setEmail(val);
            if (errors.email) setErrors((prev) => ({ ...prev, email: "" }));
          }}
          error={errors.email}
        />
        <Select
          label="State"
          placeholder="Select your State"
          value={state}
          options={NIGERIAN_STATES}
          onSelect={(val) => {
            setState(val);
            if (errors.state) setErrors((prev) => ({ ...prev, state: "" }));
          }}
          error={errors.state}
        />
        <Input
          label="Password"
          placeholder="Enter your password"
          autoCapitalize="none"
          value={password}
          onChangeText={(val) => {
            setPassword(val);
            if (errors.password)
              setErrors((prev) => ({ ...prev, password: "" }));
          }}
          error={errors.password}
          isPassword
        />
      </View>

      <View className="mt-8">
        <Button
          title="Continue"
          isLoading={isLoading}
          onPress={onSubmit}
          textStyle={{ fontSize: 16, fontFamily: "NunitoSans_700Bold" }}
        />
      </View>

      <View className="flex-row items-center justify-center mt-6">
        <Text
          className="text-gray-500"
          style={{ fontFamily: "Manrope_400Regular", fontSize: 14 }}
        >
          Already have an account?{" "}
        </Text>
        <TouchableOpacity onPress={() => router.push("/(auth)/login")}>
          <Text
            className="text-primary"
            style={{ fontFamily: "Manrope_700Bold", fontSize: 14 }}
          >
            Login
          </Text>
        </TouchableOpacity>
      </View>
    </Container>
  );
}
