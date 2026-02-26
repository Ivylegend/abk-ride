import { Redirect } from "expo-router";

export default function Index() {
  const isAuthenticated = true;

  // If authenticated, go to home; otherwise go to splash
  if (isAuthenticated) {
    return <Redirect href="/(drawer)" />;
  }

  return <Redirect href="/splash" />;
}
