/**
 * Vehicle illustrations.
 *
 *  - <VehicleTopDown />  bird's-eye view, nose pointing north (0°). Used as the
 *    live map marker and rotated to the vehicle's heading.
 *  - <VehicleSide />     side profile for selection cards and onboarding.
 *
 * Art kinds: "car" (standard), "luxury" (executive black), "tricycle" (keke
 * napep / maruwa) and "motorcycle" (okada / bike).
 */
import { palette } from "@/constants/theme";
import React from "react";
import Svg, {
  Circle,
  Defs,
  Ellipse,
  G,
  LinearGradient,
  Path,
  Rect,
  Stop,
} from "react-native-svg";

export type VehicleArt = "car" | "luxury" | "tricycle" | "motorcycle";

/* ------------------------------------------------------------------ */
/* Top-down (map)                                                      */
/* ------------------------------------------------------------------ */

const TopCar = ({ body, roof, glass }: { body: string; roof: string; glass: string }) => (
  <Svg width="100%" height="100%" viewBox="0 0 40 72">
    <Defs>
      <LinearGradient id="carShine" x1="0" y1="0" x2="1" y2="0">
        <Stop offset="0" stopColor="#FFFFFF" stopOpacity="0" />
        <Stop offset="0.5" stopColor="#FFFFFF" stopOpacity="0.28" />
        <Stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
      </LinearGradient>
    </Defs>
    {/* soft ground shadow */}
    <Ellipse cx="20" cy="38" rx="17" ry="33" fill="#000" opacity="0.16" />
    {/* mirrors */}
    <Ellipse cx="4.2" cy="24" rx="2.6" ry="1.8" fill={body} />
    <Ellipse cx="35.8" cy="24" rx="2.6" ry="1.8" fill={body} />
    {/* body */}
    <Rect x="5" y="3" width="30" height="65" rx="11" fill={body} />
    <Rect x="5" y="3" width="30" height="65" rx="11" fill="url(#carShine)" />
    {/* headlights */}
    <Rect x="8" y="4.2" width="6" height="2.6" rx="1.3" fill="#FFF6C9" />
    <Rect x="26" y="4.2" width="6" height="2.6" rx="1.3" fill="#FFF6C9" />
    {/* taillights */}
    <Rect x="8" y="64.6" width="6" height="2.2" rx="1.1" fill="#FF5A5F" />
    <Rect x="26" y="64.6" width="6" height="2.2" rx="1.1" fill="#FF5A5F" />
    {/* windshield */}
    <Path d="M9 21 Q20 15.5 31 21 L29 29 Q20 26.5 11 29 Z" fill={glass} />
    {/* roof */}
    <Rect x="10.5" y="29" width="19" height="22" rx="4" fill={roof} />
    {/* rear window */}
    <Path d="M11 51 Q20 53.5 29 51 L30.5 57.5 Q20 61 9.5 57.5 Z" fill={glass} />
    {/* side windows */}
    <Rect x="7.4" y="30" width="2" height="19" rx="1" fill={glass} />
    <Rect x="30.6" y="30" width="2" height="19" rx="1" fill={glass} />
  </Svg>
);

const TopTricycle = () => (
  <Svg width="100%" height="100%" viewBox="0 0 44 72">
    <Ellipse cx="22" cy="40" rx="19" ry="30" fill="#000" opacity="0.16" />
    {/* front wheel */}
    <Rect x="19" y="2" width="6" height="11" rx="3" fill={palette.ink} />
    {/* handlebar */}
    <Rect x="12" y="11" width="20" height="2.6" rx="1.3" fill={palette.ink3} />
    {/* rear wheels peeking out */}
    <Rect x="2" y="50" width="5" height="12" rx="2.5" fill={palette.ink} />
    <Rect x="37" y="50" width="5" height="12" rx="2.5" fill={palette.ink} />
    {/* green body under canopy */}
    <Path d="M14 14 L30 14 L38 30 L38 64 Q38 68 34 68 L10 68 Q6 68 6 64 L6 30 Z" fill={palette.brandDeep} />
    {/* yellow canopy */}
    <Path
      d="M13 18 Q22 14 31 18 L37 32 L37 62 Q37 66 33 66 L11 66 Q7 66 7 62 L7 32 Z"
      fill="#F7C531"
    />
    {/* canopy ribs */}
    <Rect x="9" y="40" width="26" height="1.6" rx="0.8" fill="#D9A514" />
    <Rect x="9" y="52" width="26" height="1.6" rx="0.8" fill="#D9A514" />
    {/* green stripe */}
    <Rect x="19.5" y="18" width="5" height="48" rx="2" fill={palette.brand} />
    {/* windshield */}
    <Path d="M15 19 Q22 16.5 29 19 L31 24 Q22 21.6 13 24 Z" fill="#20302A" opacity="0.85" />
  </Svg>
);

const TopMotorcycle = () => (
  <Svg width="100%" height="100%" viewBox="0 0 30 72">
    <Ellipse cx="15" cy="38" rx="11" ry="31" fill="#000" opacity="0.16" />
    {/* wheels */}
    <Rect x="11.5" y="2" width="7" height="15" rx="3.5" fill={palette.ink} />
    <Rect x="11" y="54" width="8" height="16" rx="4" fill={palette.ink} />
    {/* body */}
    <Path d="M10 16 L20 16 L21 56 Q15 60 9 56 Z" fill={palette.ink3} />
    {/* tank */}
    <Ellipse cx="15" cy="27" rx="5" ry="6.5" fill={palette.brand} />
    {/* handlebar */}
    <Rect x="2" y="17" width="26" height="2.8" rx="1.4" fill={palette.ink} />
    <Circle cx="3" cy="18.4" r="2" fill={palette.ink3} />
    <Circle cx="27" cy="18.4" r="2" fill={palette.ink3} />
    {/* rider shoulders + helmet */}
    <Ellipse cx="15" cy="40" rx="10" ry="6" fill="#2B3A33" />
    <Circle cx="15" cy="36" r="5.6" fill={palette.brand} />
    <Path d="M11.2 33.8 Q15 31 18.8 33.8 L18 35.6 Q15 34 12 35.6 Z" fill="#0B1210" opacity="0.75" />
    {/* headlight */}
    <Circle cx="15" cy="3.6" r="1.6" fill="#FFF6C9" />
  </Svg>
);

export const VehicleTopDown = ({ art }: { art: VehicleArt }) => {
  switch (art) {
    case "luxury":
      return <TopCar body="#151B19" roof="#232C28" glass="#3E4C46" />;
    case "tricycle":
      return <TopTricycle />;
    case "motorcycle":
      return <TopMotorcycle />;
    case "car":
    default:
      return <TopCar body="#FFFFFF" roof="#EEF2F0" glass="#22302B" />;
  }
};

/** Aspect ratio (w/h) of each top-down drawing, for sizing markers. */
export const TOP_DOWN_ASPECT: Record<VehicleArt, number> = {
  car: 40 / 72,
  luxury: 40 / 72,
  tricycle: 44 / 72,
  motorcycle: 30 / 72,
};

/* ------------------------------------------------------------------ */
/* Side profile (cards)                                                */
/* ------------------------------------------------------------------ */

const Wheel = ({ cx, cy, r }: { cx: number; cy: number; r: number }) => (
  <G>
    <Circle cx={cx} cy={cy} r={r} fill={palette.ink} />
    <Circle cx={cx} cy={cy} r={r * 0.48} fill="#C9D1CD" />
    <Circle cx={cx} cy={cy} r={r * 0.16} fill={palette.ink} />
  </G>
);

const SideCar = ({ body, glass, accent }: { body: string; glass: string; accent: string }) => (
  <Svg width="100%" height="100%" viewBox="0 0 100 56">
    <Ellipse cx="50" cy="50" rx="42" ry="3.2" fill="#000" opacity="0.1" />
    <Path
      d="M7 38 C7 32.5 11 30.2 17 29.4 L30 27.6 L40.5 18.6 C42.4 17 45 16 47.8 16 L64.5 16 C67.8 16 70.6 17.4 72.6 19.8 L79.4 27.6 L86.6 29.4 C91 30.6 93 33.4 93 37.6 L93 41.4 C93 43.4 91.4 45 89.4 45 L10 45 C8.3 45 7 43.7 7 42 Z"
      fill={body}
    />
    <Path d="M33.5 27.6 L42.4 20 C43.6 19 45.2 18.4 46.8 18.4 L55.4 18.4 L55.4 27.6 Z" fill={glass} />
    <Path d="M58.4 18.4 L64.2 18.4 C66.4 18.4 68.4 19.4 69.8 21 L75.4 27.6 L58.4 27.6 Z" fill={glass} />
    <Rect x="86" y="32" width="6" height="3" rx="1.5" fill="#FFE58A" />
    <Rect x="8" y="33" width="4" height="3" rx="1.5" fill="#FF5A5F" />
    <Rect x="14" y="36.6" width="72" height="1.6" rx="0.8" fill={accent} opacity="0.9" />
    <Wheel cx={26} cy={45} r={7.6} />
    <Wheel cx={74} cy={45} r={7.6} />
  </Svg>
);

const SideTricycle = () => (
  <Svg width="100%" height="100%" viewBox="0 0 100 56">
    <Ellipse cx="50" cy="51" rx="40" ry="3" fill="#000" opacity="0.1" />
    {/* canopy */}
    <Path d="M18 10 L72 10 C77 10 80 12.6 80 17 L80 20 L16 20 L16 13 C16 11.3 17 10 18 10 Z" fill="#F7C531" />
    <Rect x="16" y="18" width="64" height="2.4" fill="#D9A514" />
    {/* pillars */}
    <Rect x="19" y="20" width="3" height="14" fill={palette.ink3} />
    <Path d="M76 20 L79 20 L86 31 L83 32 Z" fill={palette.ink3} />
    {/* windshield */}
    <Path d="M78 20.5 L85 30.5 L79 30.5 L74 21 Z" fill="#9FC3D4" opacity="0.7" />
    {/* body */}
    <Path
      d="M15 31 L72 31 L80 28 L88 28 C90 28 91 30 90.4 32 L86 42 L16 42 C14 42 12.6 40.6 12.6 38.6 L12.6 33.4 C12.6 32 13.6 31 15 31 Z"
      fill={palette.brandDeep}
    />
    <Rect x="14" y="35" width="70" height="2" rx="1" fill={palette.lime} />
    {/* seat */}
    <Rect x="24" y="25" width="26" height="6" rx="3" fill="#2B3A33" />
    <Wheel cx={28} cy={44} r={7.2} />
    <Wheel cx={82} cy={45} r={6.4} />
  </Svg>
);

const SideMotorcycle = () => (
  <Svg width="100%" height="100%" viewBox="0 0 100 56">
    <Ellipse cx="50" cy="51" rx="38" ry="3" fill="#000" opacity="0.1" />
    <Wheel cx={22} cy={42} r={10} />
    <Wheel cx={78} cy={42} r={10} />
    {/* frame */}
    <Path d="M22 42 L38 30 L62 30 L78 42" stroke={palette.ink3} strokeWidth="3.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    <Path d="M66 18 L78 42" stroke={palette.ink3} strokeWidth="3.2" strokeLinecap="round" />
    {/* tank + seat */}
    <Path d="M40 29 C42 22.8 54 21.6 59.4 25 L62 30 L40 30 Z" fill={palette.brand} />
    <Path d="M26 28.6 L42 27.4 L41 31 L28 31.6 C26.2 31.6 25.4 30 26 28.6 Z" fill="#2B3A33" />
    {/* handlebar */}
    <Path d="M62 17 L71 16" stroke={palette.ink} strokeWidth="3" strokeLinecap="round" />
    <Circle cx="80" cy="30" r="2.4" fill="#FFE58A" />
    {/* rider */}
    <Path d="M38 27 L46 12.6" stroke="#2B3A33" strokeWidth="6.4" strokeLinecap="round" />
    <Path d="M46 15 L63 18" stroke="#2B3A33" strokeWidth="4" strokeLinecap="round" />
    <Path d="M38 28 L52 36 L50 44" stroke={palette.ink} strokeWidth="4.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    <Circle cx="48" cy="7.6" r="6.2" fill={palette.brand} />
    <Path d="M49.5 4.4 L55 6.6 L54.4 9.6 L49 9.2 Z" fill={palette.ink} opacity="0.8" />
  </Svg>
);

export const VehicleSide = ({ art }: { art: VehicleArt }) => {
  switch (art) {
    case "luxury":
      return <SideCar body="#151B19" glass="#3E4C46" accent="#C9A75B" />;
    case "tricycle":
      return <SideTricycle />;
    case "motorcycle":
      return <SideMotorcycle />;
    case "car":
    default:
      return <SideCar body="#F2F5F3" glass="#22302B" accent={palette.brand} />;
  }
};
