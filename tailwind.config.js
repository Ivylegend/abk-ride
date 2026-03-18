/** @type {import('tailwindcss').Config} */
module.exports = {
  // NOTE: Update this to include the paths to all files that contain Nativewind classes.
  content: ["./app/**/*.{js,jsx,ts,tsx}", "./components/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        primary: "#3DC75A",
        darkGreen: "#2A8E40",
        oliveGreen: "#838B16",
        mutedGray: "#D9D9D9B2",
      },
      fontFamily: {
        // Nunito Sans (Headings)
        "heading-light": ["NunitoSans_300Light"],
        heading: ["NunitoSans_400Regular"],
        "heading-semibold": ["NunitoSans_600SemiBold"],
        "heading-bold": ["NunitoSans_700Bold"],
        "heading-extrabold": ["NunitoSans_800ExtraBold"],
        "heading-black": ["NunitoSans_900Black"],

        // Manrope (Body)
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
