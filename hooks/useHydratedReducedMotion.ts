import { useSyncExternalStore } from "react";
import { useReducedMotion } from "motion/react";

const subscribe = () => () => {};

/**
 * `useReducedMotion`, but false until hydration ends. The server cannot know
 * this setting, so using it earlier makes React rebuild the whole page.
 */
export const useHydratedReducedMotion = () => {
  const isHydrated = useSyncExternalStore(subscribe, () => true, () => false);
  const shouldReduceMotion = useReducedMotion();
  return isHydrated && Boolean(shouldReduceMotion);
};
