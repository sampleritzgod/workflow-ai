import assert from "node:assert/strict";
import test from "node:test";
import { gmailThreadToMetadata } from "@/lib/email/fetch-threads";
import { extractHeader, extractThreadHeader } from "@/lib/email/transform";

test("extractHeader is case-insensitive and distinguishes missing from empty", () => {
  const headers = [
    { name: "sUbJeCt", value: "" },
    { name: "From", value: "Ada <ada@example.com>" },
  ];

  assert.equal(extractHeader(headers, "subject"), "");
  assert.equal(extractHeader(headers, "missing"), undefined);
});

test("extractThreadHeader searches older messages when the latest omits Subject", () => {
  const messages = [
    { payload: { headers: [{ name: "Subject", value: "Quarterly plan" }] } },
    { payload: { headers: [{ name: "From", value: "Grace <grace@example.com>" }] } },
  ];

  assert.equal(extractThreadHeader(messages, "Subject"), "Quarterly plan");
});

test("metadata parser preserves an explicitly empty subject", () => {
  const metadata = gmailThreadToMetadata({
    id: "thread-empty-subject",
    snippet: "Body preview",
    messages: [
      {
        id: "message-1",
        internalDate: new Date("2026-06-18T12:00:00.000Z"),
        labelIds: ["INBOX", "UNREAD"],
        payload: {
          headers: [
            { name: "Subject", value: "" },
            { name: "From", value: "Lin <lin@example.com>" },
          ],
        },
      },
    ],
  });

  assert.ok(metadata);
  assert.equal(metadata.subject, "");
  assert.equal(metadata.sender, "Lin");
  assert.equal(metadata.senderEmail, "lin@example.com");
  assert.equal(metadata.unread, true);
  assert.equal(metadata.receivedAt.toISOString(), "2026-06-18T12:00:00.000Z");
});

test("metadata parser uses '(no subject)' only when no Subject header exists", () => {
  const metadata = gmailThreadToMetadata({
    id: "thread-missing-subject",
    messages: [
      {
        id: "message-1",
        internalDate: new Date("2026-06-18T12:00:00.000Z"),
        payload: {
          headers: [{ name: "From", value: "No Subject <none@example.com>" }],
        },
      },
    ],
  });

  assert.ok(metadata);
  assert.equal(metadata.subject, "(no subject)");
});
