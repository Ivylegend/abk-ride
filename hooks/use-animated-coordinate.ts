import { bearing, distanceKm, LatLng, lerpAngle, lerpCoord } from "@/lib/geo";
import { useEffect, useRef, useState } from "react";

interface Options {
  /** Heading reported by the device/backend, if any (degrees). */
  heading?: number | null;
  /** Clamp for a single glide. */
  minDuration?: number;
  maxDuration?: number;
}

const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

/**
 * Smoothly moves a marker between sparse GPS fixes.
 *
 * Location updates arrive every few seconds. Jumping the marker looks broken,
 * so each new fix starts a glide from the *currently displayed* position to
 * the new one, lasting roughly as long as the gap between fixes. The result
 * is continuous motion, and the vehicle turns to face where it is going.
 */
export function useAnimatedCoordinate(target: LatLng | null, opts: Options = {}) {
  const { heading: reportedHeading, minDuration = 500, maxDuration = 4500 } = opts;

  const [state, setState] = useState<{ coord: LatLng | null; heading: number }>({
    coord: target,
    heading: reportedHeading ?? 0,
  });

  const displayed = useRef<LatLng | null>(target);
  const displayedHeading = useRef<number>(reportedHeading ?? 0);
  const lastFixAt = useRef<number>(0);
  const raf = useRef<number | null>(null);

  useEffect(() => {
    if (!target) return;

    const from = displayed.current;
    // First fix, or a teleport (> 2 km) — snap instead of gliding across town.
    if (!from || (distanceKm(from, target) ?? 0) > 2) {
      displayed.current = target;
      if (reportedHeading != null) displayedHeading.current = reportedHeading;
      setState({ coord: target, heading: displayedHeading.current });
      lastFixAt.current = Date.now();
      return;
    }

    const movedKm = distanceKm(from, target) ?? 0;
    const fromHeading = displayedHeading.current;
    const toHeading =
      reportedHeading != null
        ? reportedHeading
        : movedKm > 0.004 // ~4 m: ignore GPS jitter
          ? bearing(from, target)
          : fromHeading;

    const now = Date.now();
    const gap = lastFixAt.current ? now - lastFixAt.current : minDuration;
    lastFixAt.current = now;
    const duration = Math.min(maxDuration, Math.max(minDuration, gap * 0.95));
    const start = now;

    if (raf.current) cancelAnimationFrame(raf.current);
    let lastPaint = 0;

    const step = () => {
      const t = Math.min(1, (Date.now() - start) / duration);
      const coord = lerpCoord(from, target, t);
      // Turn quickly (first 35% of the glide), then hold the heading.
      const h = lerpAngle(fromHeading, toHeading, easeInOut(Math.min(1, t / 0.35)));
      displayed.current = coord;
      displayedHeading.current = h;

      // Paint at ~30 fps to keep the JS thread free.
      const paintNow = Date.now();
      if (paintNow - lastPaint > 32 || t === 1) {
        lastPaint = paintNow;
        setState({ coord, heading: h });
      }
      if (t < 1) raf.current = requestAnimationFrame(step);
    };
    raf.current = requestAnimationFrame(step);

    return () => {
      if (raf.current) cancelAnimationFrame(raf.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target?.latitude, target?.longitude, reportedHeading]);

  return state;
}
