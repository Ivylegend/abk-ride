import { useWindowDimensions } from "react-native";

/**
 * Layout breakpoints driven by the *window* size, so the UI adapts when an
 * iPhone Duo is unfolded, when the app runs in iPad split view, or when the
 * device rotates. (Per Apple/Expo guidance, hinge state is not used for layout.)
 */
export function useAdaptiveLayout() {
  const { width, height } = useWindowDimensions();
  const shortest = Math.min(width, height);
  const isWide = width >= 700;
  const isLandscape = width > height;

  return {
    width,
    height,
    isWide,
    isLandscape,
    isCompact: shortest < 380,
    /** Max width for forms and reading content. */
    contentMaxWidth: isWide ? 560 : width,
    /** Width of the floating side panel used on wide screens. */
    panelWidth: isWide ? Math.min(440, Math.round(width * 0.42)) : width,
  };
}
