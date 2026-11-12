---
name: web-design-guidelines
description: Review UI code for Web Interface Guidelines compliance (accessibility, focus states, forms, animations, typography, images, performance). Use when asked to "review my UI", "check accessibility", "audit design", "review UX", or "check my site against best practices".
metadata:
  author: vercel
  version: "1.0.0"
  argument-hint: <file-or-pattern>
---

# Web Interface Guidelines

Review code for compliance with Vercel Web Interface Guidelines.

## How It Works

1. Load the comprehensive guidelines from [references/command.md](./references/command.md) (or fetch online from `https://raw.githubusercontent.com/vercel-labs/web-interface-guidelines/main/command.md` if online updates are required).
2. Read the specified files (or prompt user for files/pattern).
3. Check against all rules:
   - **Accessibility**: ARIA labels, semantic tags, keyboard navigation, image alts, polite live regions.
   - **Focus States**: Visible `focus-visible:ring-*`, no `outline-none` without replacement, compound `:focus-within`.
   - **Forms**: Autocomplete, correct input modes, paste allowed, clickable labels, inline errors.
   - **Animation**: `prefers-reduced-motion` support, compositor-only props (`transform`, `opacity`), no `transition: all`.
   - **Typography**: Ellipsis (`…`), curly quotes, tabular-nums, `text-wrap: balance`.
   - **Images & Performance**: Explicit dimensions, lazy loading, virtualization for 50+ items.
4. Output findings in terse `file:line` format with high signal-to-noise.
