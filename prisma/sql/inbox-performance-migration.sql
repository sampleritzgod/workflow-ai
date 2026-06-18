ALTER TABLE "IntegrationAccount"
  ADD COLUMN IF NOT EXISTS "syncCursor" TEXT,
  ADD COLUMN IF NOT EXISTS "lastSyncAttemptAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "syncComplete" BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE "ThreadMeta"
  ADD COLUMN IF NOT EXISTS "subject" TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS "sender" TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS "senderEmail" TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS "snippet" TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS "receivedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ADD COLUMN IF NOT EXISTS "unread" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "labelIds" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN IF NOT EXISTS "syncedAt" TIMESTAMP(3);

CREATE INDEX IF NOT EXISTS "ThreadMeta_gmailThreadId_idx"
  ON "ThreadMeta"("gmailThreadId");

CREATE INDEX IF NOT EXISTS "ThreadMeta_userId_receivedAt_id_idx"
  ON "ThreadMeta"("userId", "receivedAt" DESC, "id");

CREATE INDEX IF NOT EXISTS "ThreadMeta_userId_priorityScore_receivedAt_idx"
  ON "ThreadMeta"("userId", "priorityScore" DESC, "receivedAt" DESC);
