import { useEffect, useState } from "react";

/**
 * Simulates a brief async data-fetch delay so skeleton loaders can be
 * demonstrated cleanly in this frontend-only prototype.
 */
export function useSimulatedLoading(delayMs = 320, triggerKey?: string): boolean {
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    setIsLoading(true);
    const timer = window.setTimeout(() => {
      setIsLoading(false);
    }, delayMs);

    return () => window.clearTimeout(timer);
  }, [delayMs, triggerKey]);

  return isLoading;
}
