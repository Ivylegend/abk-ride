import CustomerHome from "@/components/customer/customer-home";
import LocationPrimer from "@/components/home/location-primer";
import RiderHome from "@/components/rider/rider-home";
import { useUserType } from "@/store/use-user-type";
import React from "react";

/** Home: the map experience for whichever mode the user is in. */
export default function HomeScreen() {
  const userType = useUserType((s) => s.userType);
  return (
    <LocationPrimer isRider={userType === "rider"}>
      {userType === "rider" ? <RiderHome key="rider" /> : <CustomerHome key="customer" />}
    </LocationPrimer>
  );
}
