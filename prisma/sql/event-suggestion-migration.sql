DO $$ BEGIN
  CREATE TYPE "EventSuggestionStatus" AS ENUM ('PENDING', 'CONFIRMED', 'REJECTED');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS "EventSuggestion" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "gmailThreadId" TEXT NOT NULL,
  "status" "EventSuggestionStatus" NOT NULL DEFAULT 'PENDING',
  "confidenceScore" INTEGER NOT NULL,
  "confidenceTier" TEXT NOT NULL,
  "eventDraft" JSONB NOT NULL,
  "reason" TEXT,
  "scannedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "resolvedAt" TIMESTAMP(3),
  "calendarEventId" TEXT,
  CONSTRAINT "EventSuggestion_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "EventSuggestion_userId_gmailThreadId_key"
  ON "EventSuggestion"("userId", "gmailThreadId");

CREATE INDEX IF NOT EXISTS "EventSuggestion_userId_status_idx"
  ON "EventSuggestion"("userId", "status");

DO $$ BEGIN
  ALTER TABLE "EventSuggestion"
    ADD CONSTRAINT "EventSuggestion_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;
