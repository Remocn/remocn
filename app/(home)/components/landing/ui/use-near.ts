"use client";

import {
  type RefObject,
  useEffect,
  useState,
  useSyncExternalStore,
} from "react";

function useProximity(
  ref: RefObject<Element | null>,
  margin: string,
  once: boolean,
) {
  const [inside, setInside] = useState(false);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const { isIntersecting } = entries[entries.length - 1];
        setInside(isIntersecting);
        if (once && isIntersecting) observer.disconnect();
      },
      { rootMargin: margin },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [ref, margin, once]);
  return inside;
}

/** True from the moment the element comes within 1000px of the viewport. */
export const useNear = (ref: RefObject<Element | null>) =>
  useProximity(ref, "1000px", true);

/** Whether any of the element is in the viewport. */
export const useInView = (ref: RefObject<Element | null>) =>
  useProximity(ref, "0px", false);

/** Whether the element is in the viewport, or just about to be. */
export const useOnScreen = (ref: RefObject<Element | null>) =>
  useProximity(ref, "200px", false);

function onVisibilityChange(listener: () => void) {
  document.addEventListener("visibilitychange", listener);
  return () => document.removeEventListener("visibilitychange", listener);
}

export const useTabOpen = () =>
  useSyncExternalStore(
    onVisibilityChange,
    () => document.visibilityState === "visible",
    () => true,
  );

/** Whether someone may be looking: it's on screen, and the tab is open. */
export function useWatched(ref: RefObject<Element | null>) {
  const onScreen = useProximity(ref, "100px", false);
  return useTabOpen() && onScreen;
}
