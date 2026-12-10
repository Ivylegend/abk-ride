/**
 * Product catalog: what customers can book, and which rider vehicle serves it.
 *
 * Rider vehicles (registered during onboarding):  car | tricycle | motorcycle
 * Ride products:     bike (motorcycle), keke (tricycle), car, luxury (car)
 * Courier products:  courier_bike, courier_keke, courier_car
 */
import type { VehicleArt } from "@/components/vehicles/vehicle-art";

export type RiderVehicleType = "car" | "tricycle" | "motorcycle";
export type ServiceType = "ride" | "courier";
export type ProductId =
  | "bike"
  | "keke"
  | "car"
  | "luxury"
  | "courier_bike"
  | "courier_keke"
  | "courier_car";

export interface Product {
  id: ProductId;
  service: ServiceType;
  vehicleType: RiderVehicleType;
  art: VehicleArt;
  title: string;
  tagline: string;
  capacity: string;
  /** Fallback multiplier on the backend's base preview fare. */
  multiplier: number;
  /** Average speed (km/h) around campus, for ETA estimates. */
  speedKmh: number;
}

export const PRODUCTS: Product[] = [
  {
    id: "bike",
    service: "ride",
    vehicleType: "motorcycle",
    art: "motorcycle",
    title: "Bike",
    tagline: "Beat the traffic",
    capacity: "1 seat",
    multiplier: 0.65,
    speedKmh: 30,
  },
  {
    id: "keke",
    service: "ride",
    vehicleType: "tricycle",
    art: "tricycle",
    title: "Keke / Maruwa",
    tagline: "Everyday & affordable",
    capacity: "3 seats",
    multiplier: 0.85,
    speedKmh: 22,
  },
  {
    id: "car",
    service: "ride",
    vehicleType: "car",
    art: "car",
    title: "Car",
    tagline: "Comfortable, AC rides",
    capacity: "4 seats",
    multiplier: 1,
    speedKmh: 26,
  },
  {
    id: "luxury",
    service: "ride",
    vehicleType: "car",
    art: "luxury",
    title: "Luxury",
    tagline: "Top-rated premium cars",
    capacity: "4 seats",
    multiplier: 1.8,
    speedKmh: 26,
  },
  {
    id: "courier_bike",
    service: "courier",
    vehicleType: "motorcycle",
    art: "motorcycle",
    title: "Bike courier",
    tagline: "Documents, food & small parcels",
    capacity: "Up to 10 kg",
    multiplier: 1,
    speedKmh: 30,
  },
  {
    id: "courier_keke",
    service: "courier",
    vehicleType: "tricycle",
    art: "tricycle",
    title: "Keke courier",
    tagline: "Bags, boxes & groceries",
    capacity: "Up to 60 kg",
    multiplier: 1.35,
    speedKmh: 22,
  },
  {
    id: "courier_car",
    service: "courier",
    vehicleType: "car",
    art: "car",
    title: "Car courier",
    tagline: "Fragile or bulky items",
    capacity: "Up to 120 kg",
    multiplier: 1.7,
    speedKmh: 26,
  },
];

export const productsFor = (service: ServiceType) =>
  PRODUCTS.filter((p) => p.service === service);

export const getProduct = (id?: string | null) =>
  PRODUCTS.find((p) => p.id === id);

export const defaultProductFor = (service: ServiceType): ProductId =>
  service === "ride" ? "car" : "courier_bike";

export const RIDER_VEHICLES: {
  value: RiderVehicleType;
  label: string;
  description: string;
  art: VehicleArt;
  services: string;
}[] = [
  {
    value: "motorcycle",
    label: "Motorcycle",
    description: "Bike rides and fast parcel drops",
    art: "motorcycle",
    services: "Bike rides · Bike courier",
  },
  {
    value: "tricycle",
    label: "Tricycle (Keke)",
    description: "Shared campus trips and bulky items",
    art: "tricycle",
    services: "Keke rides · Keke courier",
  },
  {
    value: "car",
    label: "Car",
    description: "Comfort, luxury and large deliveries",
    art: "car",
    services: "Car & Luxury rides · Car courier",
  },
];

/** Map any vehicle type string (including legacy "bicycle") to marker art. */
export const artForVehicleType = (type?: string | null): VehicleArt => {
  switch (type) {
    case "car":
      return "car";
    case "luxury":
      return "luxury";
    case "tricycle":
    case "keke":
      return "tricycle";
    case "motorcycle":
    case "bicycle":
    case "bike":
    default:
      return "motorcycle";
  }
};

export const vehicleLabel = (type?: string | null) =>
  RIDER_VEHICLES.find((v) => v.value === type)?.label ??
  (type === "bicycle" ? "Bicycle" : "Vehicle");
