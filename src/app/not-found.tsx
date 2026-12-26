import type { Metadata } from "next";
import { ErrorBoundaryView } from "@/components/error-boundary-view";

export const metadata: Metadata = {
  title: "Page Not Found",
  description: "The requested Turboism page could not be found.",
  robots: { index: false, follow: false },
};

export default function NotFound() {
  return <ErrorBoundaryView mode="not-found" />;
}
