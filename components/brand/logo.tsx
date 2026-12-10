/**
 * ABK Ride brand mark: a road-like "A" whose crossbar is a map pin.
 * Same geometry as assets/brand/*.svg (used for the app icons and splash).
 */
import { palette } from "@/constants/theme";
import React from "react";
import { Text, View } from "react-native";
import Svg, { Circle, Defs, G, LinearGradient, Path, Rect, Stop } from "react-native-svg";

const PIN = "M512 760 C470 700 432 668 432 612 A80 80 0 1 1 592 612 C592 668 554 700 512 760 Z";
export const BRAND_DEEP = "#0B6B30";

function Glyph({ stroke, pin, hole }: { stroke: string; pin: string; hole: string }) {
  return (
    <G>
      <Path
        d="M296 790 L512 254 L728 790"
        fill="none"
        stroke={stroke}
        strokeWidth={150}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <G transform="translate(0 -34) translate(512 640) scale(1.08) translate(-512 -640)">
        <Path d={PIN} fill={hole} transform="translate(512 640) scale(1.25) translate(-512 -640)" />
        <Path d={PIN} fill={pin} />
        <Circle cx={512} cy={610} r={30} fill={hole} />
      </G>
    </G>
  );
}

/** The bare mark (transparent background). */
export function LogoMark({
  size = 48,
  tone = "light",
  hole = BRAND_DEEP,
}: {
  size?: number;
  /** light = white A (for dark/green backgrounds); dark = ink A (for light backgrounds). */
  tone?: "light" | "dark";
  hole?: string;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 1024 1024">
      <G transform="translate(512 512) scale(0.92) translate(-512 -522)">
        <Glyph stroke={tone === "light" ? "#FFFFFF" : palette.ink} pin={palette.lime} hole={hole} />
      </G>
    </Svg>
  );
}

/** App-icon style tile (rounded square with the brand gradient). */
export function LogoTile({ size = 56 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 1024 1024">
      <Defs>
        <LinearGradient id="abkbg" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={palette.brand} />
          <Stop offset="0.6" stopColor={BRAND_DEEP} />
          <Stop offset="1" stopColor="#07461F" />
        </LinearGradient>
      </Defs>
      <Rect width={1024} height={1024} rx={230} fill="url(#abkbg)" />
      <G transform="translate(512 512) scale(0.8) translate(-512 -522)">
        <Glyph stroke="#FFFFFF" pin={palette.lime} hole={BRAND_DEEP} />
      </G>
    </Svg>
  );
}

/** Tile + "ABK Ride" wordmark. */
export function Logo({ size = 40, inverse }: { size?: number; inverse?: boolean }) {
  return (
    <View className="flex-row items-center">
      <LogoTile size={size} />
      <Text
        style={{ fontSize: size * 0.5, color: inverse ? "#FFFFFF" : palette.ink }}
        className="ml-2.5 font-heading-extrabold tracking-tight"
      >
        ABK<Text style={{ color: inverse ? palette.lime : palette.brand }}> Ride</Text>
      </Text>
    </View>
  );
}
