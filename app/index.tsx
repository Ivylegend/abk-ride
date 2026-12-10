import { Redirect } from "expo-router";

/** Entry: the splash decides where to go once auth has loaded. */
export default function Index() {
  return <Redirect href="/splash" />;
}
