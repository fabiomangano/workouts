import { useEffect, useState } from "react";

type IOSNavigator = Navigator & {
  standalone?: boolean;
};

function getIsStandalone(): boolean {
  if (typeof window === "undefined") {
    return false;
  }

  const iosStandalone = (window.navigator as IOSNavigator).standalone === true;

  const displayModeStandalone = window.matchMedia(
    "(display-mode: standalone)",
  ).matches;

  return iosStandalone || displayModeStandalone;
}

export function useStandalone(): boolean {
  const [isStandalone, setIsStandalone] = useState(getIsStandalone);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(display-mode: standalone)");

    const update = () => {
      setIsStandalone(getIsStandalone());
    };

    update();

    mediaQuery.addEventListener("change", update);

    return () => {
      mediaQuery.removeEventListener("change", update);
    };
  }, []);

  return isStandalone;
}
