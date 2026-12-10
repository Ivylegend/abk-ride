/**
 * ABK Ride design tokens.
 *
 * The palette keeps the original ABK green as the brand colour and pairs it
 * with a deep "ink" for premium hero surfaces. Every colour used in the app
 * should come from here (or the matching Tailwind token in tailwind.config.js).
 */

import { Platform, ViewStyle } from "react-native";

export const palette = {
  ink: "#0B1210",
  ink2: "#16201C",
  ink3: "#24302B",
  muted: "#5F6B66",
  subtle: "#98A29E",
  line: "#E6EBE8",
  lineStrong: "#D3DAD6",
  canvas: "#F4F6F5",
  surface: "#FFFFFF",

  brand: "#16A34A",
  brandDeep: "#0F7A37",
  brandSoft: "#E8F7EE",
  brandInk: "#052E16",
  lime: "#C8F169",

  amber: "#F5A524",
  amberSoft: "#FFF4DE",
  danger: "#E5484D",
  dangerSoft: "#FDECEC",
  info: "#2F6FEB",
  infoSoft: "#E8EFFE",
} as const;

/** Legacy names kept so older imports keep compiling. */
export const AppColors = {
  primary: palette.brand,
  darkGreen: palette.brandDeep,
  oliveGreen: "#65A30D",
  mintGreen: palette.brandSoft,
  softGreen: "#86EFAC",
  forestGreen: palette.brandInk,
  surfaceGreen: palette.canvas,
  mutedGray: palette.lineStrong,
};

export const Colors = {
  light: {
    text: palette.ink,
    background: palette.surface,
    tint: palette.brand,
    icon: palette.muted,
    tabIconDefault: palette.subtle,
    tabIconSelected: palette.brand,
    ...AppColors,
  },
  dark: {
    text: "#ECEDEE",
    background: palette.ink,
    tint: palette.brand,
    icon: palette.subtle,
    tabIconDefault: palette.subtle,
    tabIconSelected: palette.brand,
    ...AppColors,
  },
};

export const fonts = {
  display: "NunitoSans_900Black",
  heading: "NunitoSans_800ExtraBold",
  headingBold: "NunitoSans_700Bold",
  body: "Manrope_400Regular",
  bodyMedium: "Manrope_500Medium",
  bodySemibold: "Manrope_600SemiBold",
  bodyBold: "Manrope_700Bold",
  bodyExtrabold: "Manrope_800ExtraBold",
} as const;

export const radii = {
  sm: 10,
  md: 14,
  lg: 20,
  xl: 28,
  sheet: 32,
  pill: 999,
} as const;

const makeShadow = (
  elevation: number,
  opacity: number,
  radius: number,
  y: number,
): ViewStyle =>
  Platform.select<ViewStyle>({
    ios: {
      shadowColor: palette.ink,
      shadowOpacity: opacity,
      shadowRadius: radius,
      shadowOffset: { width: 0, height: y },
    },
    default: { elevation },
  }) as ViewStyle;

export const shadows = {
  sm: makeShadow(2, 0.06, 6, 2),
  md: makeShadow(6, 0.1, 14, 6),
  lg: makeShadow(14, 0.16, 28, 12),
  sheet: makeShadow(24, 0.14, 30, -6),
};

/** Muted, low-noise Google Maps style used on Android. */
export const mapStyle = [
  { elementType: "geometry", stylers: [{ color: "#F3F5F4" }] },
  { elementType: "labels.icon", stylers: [{ visibility: "off" }] },
  { elementType: "labels.text.fill", stylers: [{ color: "#6B7570" }] },
  { elementType: "labels.text.stroke", stylers: [{ color: "#F3F5F4" }] },
  {
    featureType: "administrative.land_parcel",
    stylers: [{ visibility: "off" }],
  },
  { featureType: "poi", elementType: "geometry", stylers: [{ color: "#E9EEEB" }] },
  { featureType: "poi.park", elementType: "geometry", stylers: [{ color: "#DCEFE2" }] },
  { featureType: "poi.business", stylers: [{ visibility: "off" }] },
  { featureType: "road", elementType: "geometry", stylers: [{ color: "#FFFFFF" }] },
  {
    featureType: "road.arterial",
    elementType: "labels.text.fill",
    stylers: [{ color: "#7D8782" }],
  },
  { featureType: "road.highway", elementType: "geometry", stylers: [{ color: "#E4E9E6" }] },
  { featureType: "road.local", elementType: "labels.text.fill", stylers: [{ color: "#A1AAA6" }] },
  { featureType: "transit", stylers: [{ visibility: "off" }] },
  { featureType: "water", elementType: "geometry", stylers: [{ color: "#CFE3EC" }] },
];
