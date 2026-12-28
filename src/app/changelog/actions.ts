"use server";

import { isLanguage } from "@/lib/i18n";
import { getSharedReleaseHistory } from "@/lib/releases/cached-history";
import { resolveRequestLocale } from "@/lib/request-locale";
import changelogStyles from "@/components/changelog-page.module.css";
import {
  renderChangelogBatch,
  type ChangelogBatchRequest,
  type ChangelogBatchResult,
} from "./batch";

export async function loadChangelogBatch(
  input: ChangelogBatchRequest = {},
): Promise<ChangelogBatchResult> {
  const [history, locale] = await Promise.all([
    getSharedReleaseHistory(),
    typeof input.locale === "string" && isLanguage(input.locale)
      ? Promise.resolve(input.locale)
      : resolveRequestLocale(),
  ]);

  return renderChangelogBatch(history, {
    channel: input.channel,
    query: input.query,
    offset: input.offset,
    limit: input.limit,
    locale,
    markdownClassName: changelogStyles.markdown,
  });
}
