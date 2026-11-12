Call Center Backend — API Reference
Sep 19, 2026 · @mausam
Overview
A multi-tenant call-center SaaS backend: each tenant (a business) has users with roles, customers, support tickets, AI-handled calls (voice + WhatsApp), outbound campaigns, and platform billing.
Base URL
• Production: https://api-production-9c6d.up.railway.app/api/v1
• Local dev: http://localhost:8000/api/v1
Every endpoint below is relative to this base unless noted otherwise (telephony/WhatsApp/Razorpay webhooks are provider callbacks, not for frontend use).
Auth model
1. POST /auth/signup or /auth/login returns an access token (30 min) and refresh token (14 days), JWT, Bearer scheme.
2. Send Authorization: Bearer <access_token> on every authenticated request.
3. A user can belong to multiple tenants. Login returns requires_tenant_selection: true plus a list of tenants when there's more than one membership — call /auth/switch-tenant (or pass tenant_slug on login) to pick one. Each token pair is scoped to exactly one tenant.
4. When the access token expires, call /auth/refresh with the refresh token to get a new pair.
5. Every request is authorized against the caller's role → permission codes for that tenant (full table in the last section). A 403 means the role lacks the permission; a 404 on a tenant-scoped resource ID usually means it belongs to a different tenant — tenant isolation is enforced at the query level, so cross-tenant access looks identical to "not found".
Roles (seeded per tenant)
OWNER (everything) · ADMIN (everything except billing) · MANAGER · SUPERVISOR · AGENT · ANALYST · BILLING. A tenant can also define custom roles with an arbitrary subset of permission codes.
Conventions
• All IDs are UUIDs.
• Paginated list endpoints take ?limit=50&offset=0 (limit capped at 200, default 50, unless noted).
• PATCH bodies are partial — only send fields you want to change.
• Timestamps are ISO-8601 UTC.
• Money is stored as integer paise (1/100 INR) in most models (amount_paise, price_paise) — divide by 100 to display rupees. PaymentLinkCreate is the one exception and takes amount_inr as a float.
• Errors are {"detail": "..."} with a standard HTTP status code.
Auth
POST /auth/signup — no auth
Creates a tenant + its OWNER user in one call. Also fires a best-effort email-verification email.
// request
{"company_name": "Acme Inc", "tenant_slug": "acme", "full_name": "Jane Doe", "email": "jane@acme.com", "password": "supersecret1"}
// 201 response — TokenPair
{"access_token": "...", "refresh_token": "...", "token_type": "bearer"}
tenant_slug must match ^[a-z0-9-]+$, password min 8 chars. 409 if the slug or email is already taken.
POST /auth/login — no auth
// request
{"email": "jane@acme.com", "password": "supersecret1", "tenant_slug": null}
// 200 response, single tenant — LoginResponse
{"requires_tenant_selection": false, "tenants": [], "tokens": {"access_token": "...", "refresh_token": "...", "token_type": "bearer"}}
// 200 response, multiple tenant memberships and no tenant_slug given
{"requires_tenant_selection": true, "tenants": [{"tenant_id": "...", "tenant_name": "Acme Inc", "tenant_slug": "acme", "role_name": "OWNER"}], "tokens": null}
When requires_tenant_selection is true, re-call login with tenant_slug set (or call /auth/switch-tenant after picking one from the list). 401 on bad credentials.
POST /auth/refresh — no auth
// request
{"refresh_token": "..."}
// 200 response — TokenPair (same shape as signup)
POST /auth/switch-tenant — auth required (any valid access token)
// request
{"tenant_slug": "other-co"}
// 200 response — TokenPair for the new tenant
403 if the caller has no membership in that tenant.
POST /auth/forgot-password — no auth
// request
{"email": "jane@acme.com"}
// 200 response — always the same generic message, whether or not the email exists
{"message": "If an account with that email exists, a reset link has been sent."}
POST /auth/reset-password — no auth
// request
{"token": "<token from the email link>", "new_password": "newpass123"}
// 200 response
{"message": "Password has been reset. You can now log in."}
400 if the token is invalid/expired (30 min TTL).
POST /auth/verify-email — no auth
// request
{"token": "<token from the email link>"}
// 200 response
{"message": "Email verified."}
400 if invalid/expired (24h TTL).
POST /auth/resend-verification — auth required
No body. Returns {"message": "Verification email sent."} or {"message": "Email is already verified."}.
Emails (reset/verification) are only actually sent if SMTP_HOST is configured server-side; otherwise the link is logged server-side instead — useful for testing the flow without a mailbox, but flag this to whoever owns deployment before relying on it for real users.
Users & Tenants
GET /users/me — auth required
Returns the caller's profile + resolved permissions for the current tenant.
{"user_id": "...", "email": "jane@acme.com", "full_name": "Jane Doe", "tenant_id": "...", "role_name": "OWNER", "permission_codes": ["agents.manage", "agents.read", "..."]}
GET /users — permission users.read
List team members (memberships) in the current tenant.
[{"membership_id": "...", "user_id": "...", "email": "bob@acme.com", "full_name": "Bob", "role_name": "AGENT", "status": "active", "created_at": "..."}]
status is one of invited | active | disabled.
POST /users/invite — permission users.manage
// request
{"email": "bob@acme.com", "full_name": "Bob", "role_name": "AGENT"}
// 201 response
{"membership_id": "...", "email": "bob@acme.com", "temporary_password": "a1b2c3..."}
temporary_password is only returned when a brand-new user account was created (no email-invite flow yet — relay it out of band). If the email already has an account, they're just added to this tenant and temporary_password is null. 400 for an unknown role_name, 409 if already a member.
PATCH /users/{membership_id} — permission users.manage
Change a team member's role and/or membership status. Both fields optional/partial.
// request
{"role_name": "MANAGER", "status": "disabled"}
// 200 response — same shape as GET /users item
409 if this would remove the tenant's last active OWNER. 400 for an unknown role.
GET /tenants/me — auth required
{"id": "...", "name": "Acme Inc", "slug": "acme", "industry": null, "timezone": "UTC", "country": null, "currency": "USD", "status": "trial", "spam_protection_enabled": true, "spam_call_window_minutes": 60, "spam_call_threshold": 5, "created_at": "..."}
status is trial | active | suspended | cancelled.
PATCH /tenants/me — permission settings.manage
All fields optional/partial — name, industry, timezone, country, currency, spam_protection_enabled, spam_call_window_minutes (1–1440), spam_call_threshold (1–1000). Returns the updated TenantRead (same shape as GET).
Customers
GET /customers?limit=50&offset=0 — permission customers.read
[{"id": "...", "name": "John Smith", "phone": "+15551234567", "email": null, "tags": ["vip"], "created_at": "...", "updated_at": "..."}]
POST /customers — permission customers.manage
// request
{"name": "John Smith", "phone": "+15551234567", "email": null, "tags": ["vip"]}
// 201 response — CustomerRead (same shape as list item)
name required, everything else optional (tags defaults to []).
GET /customers/{customer_id} — permission customers.read
Returns CustomerRead. 404 if not found or belongs to another tenant.
PATCH /customers/{customer_id} — permission customers.manage
All fields optional/partial — name, phone, email, tags. Returns CustomerRead.
DELETE /customers/{customer_id} — permission customers.manage
204 on success. Deleting a customer cascade-deletes their tickets and campaign-contact rows at the database level — confirm with the user before calling this from the UI.
Tickets
GET /tickets?limit=50&offset=0 — permission tickets.read
[{"id": "...", "customer_id": "...", "assigned_to_user_id": null, "subject": "Billing question", "status": "open", "priority": "medium", "created_at": "...", "updated_at": "..."}]
status: open | pending | resolved | closed. priority: low | medium | high | urgent.
POST /tickets — permission tickets.manage
// request
{"customer_id": "...", "subject": "Billing question", "priority": "medium"}
// 201 response — TicketRead (same shape as list item)
priority optional, defaults to medium. status always starts open.
GET /tickets/{ticket_id} — permission tickets.read
PATCH /tickets/{ticket_id} — permission tickets.manage
All fields optional/partial — status, priority, assigned_to_user_id. This is also how you assign a ticket to a team member: {"assigned_to_user_id": "<user id>"}.
GET /tickets/{ticket_id}/comments — permission tickets.read
[{"id": "...", "ticket_id": "...", "author_user_id": "...", "body": "Called back, resolved.", "created_at": "..."}]
POST /tickets/{ticket_id}/comments — permission tickets.manage
// request
{"body": "Called back, resolved."}
// 201 response — TicketCommentRead (author_user_id is the caller)
Calls
GET /calls?limit=50&offset=0 — permission calls.read
[{"id": "...", "customer_id": "...", "ai_agent_id": "...", "direction": "inbound", "status": "completed", "from_number": "+15551234567", "to_number": "+15557654321", "started_at": "...", "ended_at": "...", "duration_seconds": 142, "recording_url": null, "created_at": "..."}]
direction: inbound | outbound. status: queued | ringing | in_progress | completed | failed | no_answer.
POST /calls — permission calls.manage
// request (outbound — actually places a real Twilio call)
{"customer_id": "...", "direction": "outbound", "to_number": "+15551234567", "from_number": "+15557654321", "ai_agent_id": "..."}
For direction: outbound, to_number, from_number and ai_agent_id are required and this really dials out via Twilio. For direction: inbound, this only logs a call that happened outside the system — real inbound calls arrive through the Twilio webhook, not this endpoint.
GET /calls/{call_id} — permission calls.read
GET /calls/{call_id}/transcript — permission calls.read
Full turn-by-turn message log for the call (from the conversation/messages store).
AI Agents & Phone Numbers
GET /ai-agents — permission agents.read
[{"id": "...", "name": "Receptionist", "description": null, "status": "draft", "language": "en-IN", "voice": null, "greeting": null, "system_prompt": "You are a helpful call center assistant.", "max_call_duration_seconds": 300, "no_response_timeout_seconds": 6, "max_no_response_retries": 2, "no_response_prompt": "...", "max_duration_message": "...", "no_response_end_message": "...", "created_at": "...", "updated_at": "..."}]
status: draft | active | disabled.
POST /ai-agents — permission agents.manage
Body = any subset of the fields above except id/status/timestamps (all have sane defaults — only name is required). Returns AIAgentRead (201).
GET /ai-agents/{agent_id} — permission agents.read
PATCH /ai-agents/{agent_id} — permission agents.manage
All fields optional/partial, including status here (to activate/disable an agent).
GET /ai-agents/{agent_id}/tools — permission agents.read
[{"id": "...", "tool_name": "create_ticket", "enabled": true, "configuration": {}}]
PUT /ai-agents/{agent_id}/tools — permission agents.manage
Upsert (create-or-update) one tool's enabled state for this agent.
// request
{"tool_name": "create_ticket", "enabled": true, "configuration": {}}
// 200 response — AIAgentToolRead
400 if tool_name isn't a real tool in the tool registry (transfer_call, create_ticket, create_payment_link, etc.).
GET /phone-numbers — permission agents.read
[{"id": "...", "e164_number": "+15551234567", "provider": "twilio", "ai_agent_id": "...", "created_at": "..."}]
POST /phone-numbers — permission agents.manage
Registers a number the tenant already owns in Twilio (BYO), without buying anything.
{"e164_number": "+15551234567", "ai_agent_id": "..."}
GET /phone-numbers/available?country=US&area_code=415 — permission agents.manage
Searches numbers available to buy right now (on the tenant's own Twilio if connected, otherwise the platform's shared account).
[{"phone_number": "+14155551212", "friendly_name": "(415) 555-1212", "locality": "San Francisco", "region": "CA"}]
424 if the Twilio integration can't service the request.
POST /phone-numbers/provision — permission agents.manage
Actually buys a number (real, recurring cost) and wires its webhook to this platform.
{"phone_number": "+14155551212", "ai_agent_id": "..."}
Blocked Callers
GET /blocked-callers — permission calls.read
[{"id": "...", "e164_number": "+15551234567", "reason": "manual", "created_at": "..."}]
Numbers can also land here automatically (spam protection, see Tenants settings) — those get reason: "spam_protection" or similar rather than "manual".
POST /blocked-callers — permission calls.manage
{"e164_number": "+15551234567", "reason": "manual"}
409 if already blocked.
DELETE /blocked-callers/{blocked_caller_id} — permission calls.manage
204 on success.
WhatsApp
GET /whatsapp-accounts — permission conversations.read
[{"id": "...", "phone_number_id": "...", "waba_id": "...", "display_phone_number": "+15551234567", "created_at": "..."}]
POST /whatsapp-accounts — permission conversations.manage
Connects a tenant's Meta WhatsApp Business number (Tech Provider model — one Meta app shared across tenants).
{"phone_number_id": "...", "waba_id": "...", "display_phone_number": "+15551234567", "access_token": "..."}
access_token is encrypted at rest and never returned by any GET.
GET/POST /webhooks/whatsapp/meta are Meta's own webhook callbacks (verification challenge + inbound message delivery) — not for frontend use.
Payments (customer-facing)
Razorpay Payment Links your staff/AI agent sends a customer to collect money — not platform billing (see Billing section below for that).
GET /payment-links — permission payments.read
[{"id": "...", "customer_id": "...", "amount_paise": 50000, "currency": "INR", "description": "Invoice #123", "short_url": "https://rzp.io/i/abc123", "status": "created", "created_at": "..."}]
status: created | paid | expired | cancelled.
POST /payment-links — permission payments.manage
// request — note amount_inr (rupees, float), unlike every other money field in this API
{"customer_id": "...", "amount_inr": 500.00, "description": "Invoice #123"}
// 201 response — PaymentLinkRead (share short_url with the customer)
424 if Razorpay isn't configured/reachable.
POST /webhooks/payment/razorpay is Razorpay's own webhook (payment-link paid, subscription events) — not for frontend use.
Billing & Subscriptions (platform billing)
What the tenant pays us to use the platform — separate from the customer-facing Payments section above. All endpoints need permission billing.manage (granted to OWNER and the BILLING role).
GET /billing/plans
[{"id": "...", "code": "starter", "name": "Starter", "price_paise": 490000, "currency": "INR", "billing_interval": "month"}]
Seeded plans: starter (₹4,900/mo), growth (₹19,900/mo), scale (₹49,900/mo). billing_interval: month | year.
GET /billing/subscription
The tenant's most recent subscription. 404 if the tenant has never subscribed — treat that as "no active plan" in the UI, not an error state.
{"id": "...", "plan_id": "...", "provider_subscription_id": "sub_...", "status": "active", "current_period_end": "...", "cancel_at_period_end": false, "created_at": "..."}
status: created | active | past_due | cancelled | completed.
POST /billing/subscription
// request
{"plan_code": "growth"}
// 201 response — SubscriptionRead (status starts "created")
After this call, complete checkout client-side with Razorpay Checkout JS using provider_subscription_id (there's no short_url like payment links have). 409 if the tenant already has a created/active subscription. 424 if the plan has no provider_plan_id wired up yet, or Razorpay isn't configured.
POST /billing/subscription/cancel
// request
{"at_period_end": true}
// 200 response — SubscriptionRead
at_period_end: true (default) keeps it active until the paid period ends; false cancels immediately. 409 if there's no active subscription.
GET /billing/invoices?limit=50&offset=0
[{"id": "...", "subscription_id": "...", "amount_paise": 1990000, "currency": "INR", "status": "paid", "issued_at": "...", "paid_at": "..."}]
status: pending | paid | failed. Rows are created automatically from Razorpay's subscription.charged webhook.
Workflows
Simple automation: a trigger fires, a JSON-defined workflow runs.
GET /workflows — permission workflows.read
[{"id": "...", "name": "Escalate urgent tickets", "trigger": "ticket_created", "is_active": true, "definition": {}, "created_at": "...", "updated_at": "..."}]
trigger: call_ended | ticket_created | customer_created | message_received. definition is an arbitrary JSON object (the workflow engine's own DSL).
POST /workflows — permission workflows.manage
{"name": "Escalate urgent tickets", "trigger": "ticket_created", "is_active": true, "definition": {}}
GET /workflows/{workflow_id} — permission workflows.read
PATCH /workflows/{workflow_id} — permission workflows.manage
All fields optional/partial — name, is_active, definition.
GET /workflows/{workflow_id}/runs — permission workflows.read
[{"id": "...", "workflow_id": "...", "status": "completed", "trigger_payload": {}, "error": null, "started_at": "...", "completed_at": "..."}]
status: pending | running | completed | failed.
Campaigns
GET /campaigns — permission campaigns.read
[{"id": "...", "name": "Spring Promo", "channel": "voice", "status": "draft", "ai_agent_id": "...", "whatsapp_template_name": null, "scheduled_at": null, "created_at": "..."}]
channel: voice | whatsapp. status: draft | scheduled | running | paused | completed.
POST /campaigns — permission campaigns.manage
{"name": "Spring Promo", "channel": "voice", "ai_agent_id": "...", "whatsapp_template_name": null, "scheduled_at": null}
For channel: whatsapp, whatsapp_template_name is required (a Meta-approved template).
GET /campaigns/{campaign_id} — permission campaigns.read
POST /campaigns/{campaign_id}/contacts — permission campaigns.manage
// request
{"customer_ids": ["...", "..."]}
// 201 response — list of CampaignContactRead
[{"id": "...", "customer_id": "...", "status": "pending", "attempted_at": null, "result": {}}]
status: pending | sent | failed | completed. 1–10,000 IDs per call.
GET /campaigns/{campaign_id}/contacts — permission campaigns.read
POST /campaigns/{campaign_id}/launch — permission campaigns.manage
Moves draft → running and starts dispatching to pending contacts in the background. 409 if not currently draft.
POST /campaigns/{campaign_id}/pause — permission campaigns.manage
Moves running → paused; the background dispatcher checks this before each contact and stops cleanly. 409 if not currently running.
POST /campaigns/{campaign_id}/resume — permission campaigns.manage
Moves paused → running and resumes dispatching to whatever contacts are still pending. 409 if not currently paused.
All three action endpoints return CampaignRead (same shape as list item).
Integrations
Lets a tenant Bring Your Own Twilio/Sarvam account instead of using the platform's shared ones.
GET /integrations — permission integrations.read
[{"id": "...", "provider": "twilio", "status": "connected", "config": {}, "created_at": "..."}]
status: connected | disconnected | error. config never includes the raw secret (that's stored separately, encrypted).
POST /integrations/twilio — permission integrations.manage
{"account_sid": "AC...", "auth_token": "..."}
POST /integrations/sarvam — permission integrations.manage
{"api_key": "..."}
DELETE /integrations/{provider} — permission integrations.manage
provider is twilio or sarvam in the URL path itself (not a body). 204 on success.
Analytics
All endpoints need permission analytics.read. Good for a dashboard/reporting screen.
GET /analytics/overview
{"customers_count": 128, "calls_total": 540, "calls_by_status": {"completed": 480, "failed": 20, "no_answer": 40}, "calls_last_30_days": 90, "tickets_total": 60, "tickets_by_status": {"open": 12, "resolved": 48}, "open_tickets": 12, "active_campaigns": 2}
GET /analytics/calls?from_date=2026-08-01&to_date=2026-09-01
Date params optional, default to the last 30 days.
{"by_status": {"completed": 480}, "by_direction": {"inbound": 400, "outbound": 140}, "total_duration_seconds": 128400, "daily_volume": [{"day": "2026-08-01", "count": 12}]}
GET /analytics/tickets?from_date=...&to_date=...
{"by_status": {"open": 12, "resolved": 48}, "by_priority": {"low": 20, "medium": 30, "high": 8, "urgent": 2}, "daily_created": [{"day": "2026-08-01", "count": 3}]}
There's no resolution-time metric — the data model doesn't track a resolved_at timestamp, so don't build a UI expecting one.
GET /analytics/campaigns
{"by_status": {"draft": 1, "running": 2, "completed": 5}, "contacts_by_status": {"pending": 40, "sent": 300, "failed": 10}}
Audit Logs
GET /audit-logs?limit=50&offset=0 — permission audit.read (OWNER, ADMIN)
[{"id": "...", "actor_user_id": "...", "action": "user.invited", "resource_type": "tenant_user", "resource_id": "...", "extra": {"email": "bob@acme.com", "role_name": "AGENT"}, "created_at": "..."}]
Ordered newest-first. Logged actions today: user.invited, user.membership_updated, customer.deleted, campaign.launched / .paused / .resumed, subscription.created / .cancelled, caller.blocked / .unblocked. This is a high-signal log (access control, deletions, billing) rather than every single mutation — good for a "recent activity" or security page, not a full change-history feed.
Webhooks & internal endpoints (not for frontend use)
Documented for completeness — none of these take a user's Authorization: Bearer token, and none should be called from a browser app.
• POST /webhooks/telephony/twilio/voice, POST /webhooks/telephony/twilio/status — Twilio-signed callbacks (inbound/outbound call TwiML, status updates).
• GET/POST /webhooks/whatsapp/meta — Meta's webhook verification + inbound message delivery.
• POST /webhooks/payment/razorpay — Razorpay's webhook (payment links + subscriptions).
• GET/POST /internal/calls/{call_id}/... — service-to-service only, called by the Go realtime voice gateway, guarded by a shared internal-service token.
Permission codes reference
Code
Grants
OWNER
ADMIN
MANAGER
SUPERVISOR
AGENT
ANALYST
BILLING
calls.read
View call records/transcripts
✓
✓
✓
✓
✓
✓

calls.manage
Manage/transfer/end calls
✓
✓
✓
✓



customers.read
View customers
✓
✓
✓
✓
✓
✓

customers.manage
Create/edit/delete customers
✓
✓
✓




tickets.read
View tickets
✓
✓
✓
✓
✓


tickets.manage
Create/edit/resolve/assign tickets
✓
✓
✓
✓
✓


agents.read
View AI agent config
✓
✓
✓
✓



agents.manage
Configure AI agents, tools, phone numbers
✓
✓





workflows.read
View automation workflows
✓
✓
✓




workflows.manage
Configure automation workflows
✓
✓





campaigns.read
View campaigns
✓
✓
✓




campaigns.manage
Create/launch/pause campaigns
✓
✓
✓




conversations.read
View transcripts/WhatsApp chats
✓
✓
✓
✓
✓
✓

conversations.manage
Send WhatsApp, connect numbers
✓
✓
✓
✓
✓


integrations.read
View connected integrations
✓
✓





integrations.manage
Connect/disconnect integrations
✓
✓





payments.read
View payment links/payments
✓
✓
✓



✓
payments.manage
Create payment links
✓
✓
✓

✓


analytics.read
View analytics/reports
✓
✓
✓
✓

✓
✓
billing.manage
Manage platform billing/invoices
✓





✓
settings.manage
Manage tenant settings
✓
✓





users.read
View team members
✓
✓
✓




users.manage
Invite/remove members, assign roles
✓
✓





audit.read
View the audit log
✓
✓





assistant.use
Use internal general-purpose AI assistant
✓
✓
✓
✓
✓
✓
✓

A tenant can also create custom roles with any subset of these codes via direct DB/admin tooling (no self-serve "create role" endpoint exists yet).

---

## 18. Internal Staff Assistant

One JWT-authenticated surface per logged-in user, requiring the `assistant.use` permission (granted by default to all built-in roles: owner/admin/manager/supervisor/agent/analyst/billing).

### `POST /api/v1/assistant/chat`
Ask questions or execute staff assistance tools (customer lookup, tickets, notes, callbacks) as well as general drafting/explaining queries.
- **Request Body**:
  ```json
  {
    "conversation_id": "<uuid> | null",
    "message": "<string>"
  }
  ```
  *(Omit or pass `null` for `conversation_id` to start a new thread; pass the returned ID to continue the existing thread).*
- **Response**:
  ```json
  {
    "conversation_id": "<uuid>",
    "reply_text": "<string>"
  }
  ```

### `GET /api/v1/assistant/conversations`
Lists the current user's own assistant threads, sorted newest first.
- **Response**:
  ```json
  [
    {
      "id": "<uuid>",
      "created_at": "<datetime>"
    }
  ]
  ```

### `GET /api/v1/assistant/conversations/{id}/messages`
Retrieves the full message history for a specific thread (returns 404 if not owned by the requesting user).
- **Response**:
  ```json
  [
    {
      "id": "<uuid>",
      "direction": "inbound" | "outbound",
      "sender": "staff_user" | "ai_agent",
      "text": "<string>",
      "media_url": "<string> | null",
      "created_at": "<datetime>"
    }
  ]
  ```

---

## 19. Recent Behavior Changes

1. **AI Agent Default System Prompt**:
   - New AI voice agents default to a friendlier, less narrowly-scoped system prompt (`"You are a helpful AI assistant for this business..."`) instead of `"call center assistant"`.
2. **WhatsApp Escalations & Urgent Tickets**:
   - In WhatsApp conversations, when an agent's `transfer_call` tool fires (customer requests a human agent), the backend automatically raises an urgent Ticket so a human agent picks it up, with subject format `"WhatsApp conversation needs a human agent: ..."`.