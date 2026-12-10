/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{js,jsx,ts,tsx}", "./components/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        // Design tokens (mirror constants/theme.ts)
        ink: "#0B1210",
        "ink-2": "#16201C",
        "ink-3": "#24302B",
        muted: "#5F6B66",
        subtle: "#98A29E",
        line: "#E6EBE8",
        "line-strong": "#D3DAD6",
        canvas: "#F4F6F5",
        surface: "#FFFFFF",
        brand: "#16A34A",
        "brand-deep": "#0F7A37",
        "brand-soft": "#E8F7EE",
        "brand-ink": "#052E16",
        lime: "#C8F169",
        amber: "#F5A524",
        "amber-soft": "#FFF4DE",
        danger: "#E5484D",
        "danger-soft": "#FDECEC",
        info: "#2F6FEB",
        "info-soft": "#E8EFFE",

        // Legacy aliases
        primary: "#16A34A",
        darkGreen: "#0F7A37",
        oliveGreen: "#65A30D",
        mintGreen: "#E8F7EE",
        softGreen: "#86EFAC",
        forestGreen: "#052E16",
        surfaceGreen: "#F4F6F5",
        mutedGray: "#D3DAD6",
      },
      fontFamily: {
        "heading-light": ["NunitoSans_300Light"],
        heading: ["NunitoSans_400Regular"],
        "heading-semibold": ["NunitoSans_600SemiBold"],
        "heading-bold": ["NunitoSans_700Bold"],
        "heading-extrabold": ["NunitoSans_800ExtraBold"],
        "heading-black": ["NunitoSans_900Black"],

        "body-extralight": ["Manrope_200ExtraLight"],
        "body-light": ["Manrope_300Light"],
        body: ["Manrope_400Regular"],
        "body-medium": ["Manrope_500Medium"],
        "body-semibold": ["Manrope_600SemiBold"],
        "body-bold": ["Manrope_700Bold"],
        "body-extrabold": ["Manrope_800ExtraBold"],
      },
    },
  },
  plugins: [],
};
