import { LatLng } from "@/lib/geo";
import { offset } from "./routes";

/**
 * Demo places laid out around wherever the user is, so search works in the
 * simulator (Cupertino) as well as on campus.
 */
const SEEDS: { name: string; area: string; km: number; deg: number }[] = [
  { name: "Main Gate", area: "University Road", km: 0.6, deg: 200 },
  { name: "Faculty of Engineering", area: "Academic Area", km: 1.2, deg: 40 },
  { name: "Senate Building", area: "Central Campus", km: 0.9, deg: 10 },
  { name: "University Library", area: "Central Campus", km: 1.0, deg: 330 },
  { name: "Female Hostel (Queens Hall)", area: "Hostel Area", km: 1.8, deg: 120 },
  { name: "Male Hostel (Kings Hall)", area: "Hostel Area", km: 2.1, deg: 140 },
  { name: "Sports Complex", area: "Stadium Road", km: 2.4, deg: 260 },
  { name: "University Health Centre", area: "Health Centre Road", km: 1.4, deg: 300 },
  { name: "Student Union Building", area: "Central Campus", km: 0.8, deg: 70 },
  { name: "Campus Market", area: "Market Square", km: 1.6, deg: 180 },
  { name: "ShopRite Mall", area: "City Centre", km: 4.2, deg: 220 },
  { name: "Motor Park", area: "Old Garage", km: 3.5, deg: 160 },
  { name: "Central Mosque", area: "Mosque Road", km: 2.8, deg: 30 },
  { name: "St. Michael’s Cathedral", area: "Church Street", km: 3.1, deg: 90 },
  { name: "Mama Put Kitchen", area: "Off Hostel Road", km: 1.1, deg: 100 },
  { name: "Chicken Republic", area: "Commercial Avenue", km: 3.8, deg: 250 },
  { name: "General Hospital", area: "Hospital Road", km: 4.6, deg: 340 },
  { name: "Staff Quarters", area: "Senior Staff Estate", km: 2.6, deg: 60 },
  { name: "Airport Junction", area: "Airport Road", km: 7.5, deg: 200 },
  { name: "Total Filling Station", area: "Expressway", km: 2.2, deg: 280 },
];

export interface MockPlace {
  id: string;
  name: string;
  address: string;
  coordinate: LatLng;
}

export function mockPlaces(center: LatLng): MockPlace[] {
  return SEEDS.map((s, i) => ({
    id: `mock-place-${i}`,
    name: s.name,
    address: `${s.name}, ${s.area}`,
    coordinate: offset(center, s.km, s.deg),
  }));
}

export function searchMockPlaces(center: LatLng, query: string): MockPlace[] {
  const q = query.trim().toLowerCase();
  const all = mockPlaces(center);
  if (!q) return all.slice(0, 8);
  return all.filter((p) => p.address.toLowerCase().includes(q));
}
