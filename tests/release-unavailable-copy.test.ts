import assert from "node:assert/strict";
import test from "node:test";
import { downloadCopy } from "@/components/download-copy";
import { unavailableMessage } from "@/components/download-copy-utils";

test("each release failure code maps to a matching explanation in every locale", () => {
  for (const text of Object.values(downloadCopy)) {
    assert.equal(unavailableMessage(text, "BLOCKED"), text.blocked);
    for (const code of ["TIMEOUT", "NETWORK", "HTTP_ERROR"])
      assert.equal(unavailableMessage(text, code), text.unreachableText);
    assert.equal(unavailableMessage(text, "INVALID_RESPONSE"), text.invalidText);
    assert.equal(unavailableMessage(text, "SYNC_UNAVAILABLE"), text.unavailableText);
    assert.ok(text.unreachableText && text.invalidText);
  }
});
