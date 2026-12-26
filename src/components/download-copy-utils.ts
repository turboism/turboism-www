import type { DownloadCopy } from "./download-copy";

/** Picks the explanation that matches why the release feed could not be used. */
export function unavailableMessage(text: DownloadCopy, code: string): string {
  if (code === "BLOCKED") return text.blocked;
  if (code === "TIMEOUT" || code === "NETWORK" || code === "HTTP_ERROR")
    return text.unreachableText;
  if (code === "INVALID_RESPONSE") return text.invalidText;
  return text.unavailableText;
}
