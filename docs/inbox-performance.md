# Inbox performance architecture

The inbox request path is database-only. Gmail and OpenAI work never block the
first response.

## Exact code-path changes

| Metric | Before | After |
| --- | ---: | ---: |
| Gmail calls on inbox request | Up to 61 (1 list + 50 metadata + 10 full threads) | 0 |
| OpenAI calls on inbox request | Up to 10 | 0 |
| Threads requested by initial Gmail sync | 50 | 25 |
| Concurrent Gmail detail requests | 50 | 5 |
| Startup event-suggestion existence reads | 50 sequential reads | 0 |
| Inbox page size | 50 | 25 |
| DOM rows with 5,000 cached emails at 768px height | 5,000 without virtualization | About 20 (8 visible + 12 overscan) |

This removes 100% of Gmail and OpenAI traffic from first render, cuts the
initial Gmail metadata batch by 50%, and cuts concurrent Gmail detail pressure
by 90%.

## Runtime measurement

- `GET /api/emails/priority` emits `Server-Timing: inbox-db;dur=...`.
- `GET /api/emails/:threadId` emits `Server-Timing: thread-open;dur=...`.
- Background sync logs `GMAIL_METADATA_PAGE_SYNCED` with `synced` and
  `durationMs`.

Use browser network timings or production logs to verify the targets:

- first inbox response p95 under 1,000ms;
- first thread body response p95 under 300ms;
- repeat thread opens should be served from the five-minute React Query cache.

## Sync behavior

- The first 25 cached rows render immediately.
- A stale or empty cache schedules the latest Gmail page after the response.
- The client polls only while that background refresh is active.
- Older Gmail pages are fetched in 25-thread batches only when infinite scroll
  reaches the end of cached rows.
- Subject, sender, snippet, received time, unread state, labels, and priority
  are stored in PostgreSQL.
