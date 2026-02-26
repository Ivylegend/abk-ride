/** @type {import('tailwindcss').Config} */
module.exports = {
  // NOTE: Update this to include the paths to all files that contain Nativewind classes.
  content: ["./app/**/*.{js,jsx,ts,tsx}", "./components/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        primary: "#D80606",
        darkRed: "#AF2020",
        oliveGreen: "#838B16",
        mutedGray: "#D9D9D9B2",
      },
      fontFamily: {
        heading: ["NunitoSans_700Bold"],
        body: ["Manrope_400Regular"],
        "body-medium": ["Manrope_500Medium"],
        "body-bold": ["Manrope_700Bold"],
      },
    },
  },
  plugins: [],
};
