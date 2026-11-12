---
trigger: model_decision
description: Enforce modern design aesthetics, anti-slop principles, Vercel guidelines, and DESIGN.md consistency for all frontend and UI work.
---

# Frontend Design Excellence & Anti-Slop Guidelines

When designing, building, or modifying user interfaces in this project, adhere strictly to these principles:

## 1. Brief Inference & The Three Dials
- Infer the design direction before writing code: identify page kind, vibe, audience, and quiet constraints.
- Default dials:
  - `DESIGN_VARIANCE: 8` (1 = Rigid symmetry, 10 = Artsy/Asymmetric)
  - `MOTION_INTENSITY: 6` (1 = Static, 10 = Physics/Kinetic)
  - `VISUAL_DENSITY: 4` (1 = Airy/Spacious, 10 = Dense data)
- Never output generic "AI-slop" (e.g. repetitive purple mesh gradients, centered dark hero clichés, generic 3-card spam, cards-inside-cards-inside-cards).

## 2. Visual Quality & Image-to-Code
- When creating rich visual sections or landing pages, utilize `generate_image` or dedicated assets to establish visual truth before or alongside coding.
- Always prefer large, readable, section-specific layouts over crowded multi-column boards.
- Keep Hero sections visible within standard viewports (`min-h-[100dvh]`), headline max 2 lines desktop, subtext max 20 words, CTA visible without scrolling.
- Button text must fit on one line; never duplicate CTA intent on the same page.

## 3. Web Interface & Accessibility Guidelines (Vercel Standards)
- **Accessibility**: All interactive elements must have accessible names (`aria-label` for icon-only buttons), form controls must have `<label>`/`aria-label`, meaningful image alt tags, semantic HTML tags before ARIA.
- **Focus States**: Visible focus with `focus-visible:ring-*`. Never use `outline: none` without a focus replacement.
- **Forms**: Autocomplete attributes, correct input `type` and `inputmode`, no paste blocking, inline errors.
- **Animation**: Honor `prefers-reduced-motion`, animate composite properties (`transform`, `opacity`), avoid `transition: all`.
- **Typography**: Ellipsis (`…`) instead of three dots, tabular numbers (`tabular-nums`) for numeric data, `text-wrap: balance` on titles.

## 4. DESIGN.md & Component Reuse
- Use `DESIGN.md` in the project root or inspect reference systems in `.agents/skills/awesome-design/resources/design-md/` for production-grade design tokens (Linear, Vercel, Apple, Stripe, etc.).
- Search and integrate battle-tested UI primitives from 21st.dev using the `21st-ui` skill and 21st MCP server.
- Verify visual polish and workflows using `playwright-cli` for screenshots, DOM snapshots, and end-to-end user journeys.
