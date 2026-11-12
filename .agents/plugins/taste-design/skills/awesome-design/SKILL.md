---
name: awesome-design
description: Design system analysis and DESIGN.md generation from 70+ top tech websites (Linear, Apple, Stripe, Vercel, Supabase, Raycast, Cursor, etc.). Use when the user asks for a specific design aesthetic, wants a DESIGN.md for their project, or says "make it look like Linear / Apple / Stripe / Vercel".
---

# Awesome Design System (`DESIGN.md`) Skill

DESIGN.md is a structured design system specification format (introduced by Google Stitch and adopted by modern AI coding agents). It provides concrete color palettes, typography scales, spacing, border radiuses, component styling, and animation guidelines extracted from world-class software interfaces.

## When to Use This Skill

- When starting a new web or mobile project and defining the design tokens.
- When the user asks: *"make this look like Linear / Apple / Stripe / Vercel / Supabase"*.
- When creating or updating a `DESIGN.md` in the project root.
- When pairing with Google Stitch (`upload_design_md`, `create_design_system_from_design_md`).
- When auditing whether existing UI adheres to the declared design system.

## Available Reference Design Systems

In `resources/design-md/`, 70+ production design systems are analyzed and immediately available:

- **AI & Developer Platforms**: `linear.app`, `vercel`, `cursor`, `supabase`, `claude`, `cohere`, `mistral.ai`, `elevenlabs`, `ollama`, `replicate`, `resend`, `posthog`, `sentry`, `warp`
- **Productivity & Creative**: `apple`, `raycast`, `figma`, `framer`, `notion`, `superhuman`, `craft`, `airtable`, `slack`, `miro`
- **Fintech & Enterprise**: `stripe`, `wise`, `revolut`, `coinbase`, `kraken`, `binance`, `shopify`
- **Modern Brands**: `airbnb`, `nike`, `tesla`, `spacex`, `starbucks`, `wired`, `theverge`

## How to Apply a Design System to a Project

1. **Identify the Target Style**:
   - Check if the user specified a brand or aesthetic.
   - If user asks for "Linear style": inspect `resources/design-md/linear.app/DESIGN.md`.
   - If user asks for "Stripe style": inspect `resources/design-md/stripe/DESIGN.md`.
   - If user asks for "Vercel style": inspect `resources/design-md/vercel/DESIGN.md`.

2. **Establish `DESIGN.md` at Project Root**:
   - Copy or adapt the appropriate specification into `/DESIGN.md` in the project root.
   - Customize primary and accent brand colors to match the product's identity while preserving the rhythm, typography, and spacing tokens.

3. **Coordinate with Antigravity / Stitch MCP**:
   - If StitchMCP is enabled, use `upload_design_md` to register the design system directly.
   - Cross-check with `taste-skill` dials (`DESIGN_VARIANCE`, `MOTION_INTENSITY`, `VISUAL_DENSITY`) to maintain anti-slop principles.
