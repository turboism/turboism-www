import { DownloadCard } from "@/components/download-card";
import { releases } from "@/data/releases";

export default function DownloadPage() {
  return (
    <div className="py-8">
      <DownloadCard />

      <section className="container mx-auto px-4 py-8">
        <h2 className="mb-4 text-2xl font-bold tracking-tight">
          Compatibility
        </h2>
        <div className="rounded-lg border">
          <table className="w-full text-sm">
            <thead className="bg-muted">
              <tr>
                <th className="px-4 py-2 text-left font-medium">Turboism</th>
                <th className="px-4 py-2 text-left font-medium">Cubism Editor</th>
                <th className="px-4 py-2 text-left font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {releases.map((release) => (
                <tr key={release.version} className="border-t">
                  <td className="px-4 py-2">{release.version}</td>
                  <td className="px-4 py-2">
                    {release.compatibility.join(", ")}
                  </td>
                  <td className="px-4 py-2 capitalize">{release.channel}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
