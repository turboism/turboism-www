"use client";

import { useEffect } from "react";
import { ErrorBoundaryView } from "@/components/error-boundary-view";

export default function RouteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    const details: Record<string, string | undefined> = {
      name: error.name || "Error",
      digest: error.digest,
    };
    if (process.env.NODE_ENV !== "production" && error.message) {
      details.message = error.message;
    }
    console.error("Unhandled route error:", details);
  }, [error]);

  return <ErrorBoundaryView mode="error" onReset={reset} digest={error.digest} />;
}
