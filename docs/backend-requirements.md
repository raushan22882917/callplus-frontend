# Backend requirements to sell this as an API platform

**Status (2 Oct 2026): sections 1 and most of 2 are now implemented and deployed** in the backend
(`apps/api/app/api/v1/developer.py`, migration `f1a7c3e9d2b4`, tests in `tests/test_developer_api.py`):
API keys (`ak_live_`/`ak_test_`, scopes, hashed at rest), key auth on the public routes, per-key rate limit (429 +
`Retry-After`), `Idempotency-Key` on `POST /calls`, test mode, concurrent-call cap, signed webhooks with retries and
SSRF protection, and a usage summary. Still open: per-tenant Twilio subaccounts, usage-based invoicing, OpenAPI
publishing/versioning policy, DND/consent enforcement (section 4), live listen-in/takeover.

## 1. Developer API (contract the frontend already calls)

All under `/api/v1`, JWT-authenticated dashboard users with `integrations.manage`.

| Method | Path | Notes |
|---|---|---|
| GET | `/developer/api-keys` | list; never returns the secret |
| POST | `/developer/api-keys` | body `{name, mode: "live"\|"test", scopes[], expires_at?}` → returns `secret` **once** |
| DELETE | `/developer/api-keys/{id}` | revoke (set `revoked_at`) |
| GET/POST | `/developer/webhooks` | POST body `{url, events[]}` → returns `signing_secret` once |
| PATCH/DELETE | `/developer/webhooks/{id}` | `enabled`, `url`, `events` |
| POST | `/developer/webhooks/{id}/test` | sends a sample event, returns the delivery |
| GET | `/developer/webhooks/deliveries?limit=` | delivery log |
| GET | `/developer/usage` | `UsageSummary` (see `src/lib/types/api.ts`) |

Key format `ak_live_<random>` / `ak_test_<random>`. Store only a hash (SHA-256 of a ≥32-byte random secret is enough; bcrypt is unnecessary for high-entropy keys) plus the visible prefix.
The **public API** must accept `Authorization: Bearer ak_…` on the existing `/calls`, `/ai-agents`, `/customers` routes, enforce scopes, and resolve the tenant from the key (today a token is a user session that expires in 30 min).

## 2. Must-haves for a public API (from research)

- **Rate limits and quotas** per key and per plan; return `429` with `Retry-After`. Cap **concurrent calls** per tenant too.
- **Idempotency**: honour an `Idempotency-Key` header on `POST /calls` — a retry must not dial the customer twice.
- **Signed webhooks**: HMAC-SHA256 over `timestamp.body`, header `X-Signature` + `X-Timestamp`; retries with exponential backoff; delivery log. Events: `call.started`, `call.ended`, `call.transcript_ready`, `ticket.created`, `message.received`, `campaign.completed`.
- **Test mode**: `ak_test_` keys never dial or bill; return fake call objects.
- **Usage metering** tied to billing: call minutes, STT minutes, TTS characters, WhatsApp messages. Per-minute is the standard customer-facing meter. Rate plans above your Twilio and Sarvam cost.
- **OpenAPI spec + docs site** (FastAPI already generates it — publish `/docs` and a stable `/v1` version policy with a changelog).
- **Per-tenant Twilio subaccounts** so a customer's spam or compliance problem can be suspended without taking down everyone. Today calls use the platform's shared Twilio account unless the tenant brings their own.
- **Billing**: usage-based invoices (`POST /billing/subscription` is flat monthly only), failed-payment handling (`past_due` → suspend API keys), trial limits.

## 3. Voice quality problems every voice platform hits

Expect to measure and tune these on the Go realtime gateway (I cannot see that code from this repo):

1. **Latency** — people expect a reply in ~500–800 ms. Track per-stage timings (STT, LLM, tools, TTS) per call and expose p50/p95.
2. **Barge-in** — stop TTS audio, cancel the LLM stream and reset state within ~200 ms when the caller speaks.
3. **Turn-taking / endpointing** — too aggressive and the agent talks over people; too lax and it feels slow.
4. **Phone audio** — 8 kHz narrowband, noise and accents degrade STT; test with real PSTN calls, not browser audio.
5. **DTMF input**, **warm transfer to a human**, **dropped-call handling**, **dual-channel recording**.
6. **Live monitoring** — live transcript, listen-in and takeover. Not present in the frontend or backend.md.

## 4. India compliance (matters if customers call Indian numbers)

- **TRAI TCCCPR / DLT**: sender, header and content-template registration for commercial voice; per-call penalties are reported in the ₹1,000–10,000 range.
- **DND scrubbing before dial**, consent records, calling-hours limits, opt-out handling — enforce server-side in the campaign dispatcher, not just in the UI.
- **Recording consent** and retention/deletion controls (DPDP Act). Add a per-agent "play recording disclosure" setting and an audit trail.
- **AI disclosure**: have the agent state it is automated at call start.
- WhatsApp outbound needs Meta-approved templates (already modelled).
- Not legal advice — have counsel confirm before onboarding paying customers.

## 5. Frontend items still open

- Set `NEXT_PUBLIC_RAZORPAY_KEY_ID` in `.env.local` (empty now) or the Subscribe button errors.
- Confirm payment links: the client now sends both `amount_inr` and `amount`+`currency`; remove whichever the backend does not use.
- Live call monitoring page, per-agent latency/analytics view, public docs page.
