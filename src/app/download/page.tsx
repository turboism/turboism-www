import type { Metadata } from "next";
import {
  DownloadCard,
  DownloadUnavailable,
} from "@/components/download-card";
import { loadStableRelease } from "@/data/releases";

export const metadata: Metadata = {
  title: "Download Turboism",
  description:
    "Download the latest verified Turboism installers and portable archives with SHA-256 checksums.",
};

export const revalidate = 60;

export default async function DownloadPage() {
  const result = await loadStableRelease();

  return (
    <main className="relative min-h-[70vh] overflow-hidden bg-white">
      <div className="sacred-texture" />
      <div className="relative z-10">
        {result.available ? (
          <DownloadCard data={result.data} />
        ) : (
          <DownloadUnavailable />
        )}
      </div>
    </main>
  );
}
