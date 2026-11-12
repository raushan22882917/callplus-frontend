# Workspace Design Guidelines & Agent Configuration

This project is configured with the **Antigravity Frontend Design Suite**:

1. **Taste Skill (`design-taste-frontend`)**: Anti-slop frontend engineering framework for clean, art-directed layouts, modern typography, restrained motion, and high visual craft.
2. **Image to Code (`image-to-code`)**: Image-first visual workflow for generating design references, analyzing typography and spacing, and implementing faithful frontend code.
3. **21st MCP & UI (`21st-ui`)**: MCP integration with 21st.dev to discover and install 10,000+ shadcn/Tailwind components, company SVG logos, and UI inspiration.
4. **Web Design Guidelines (`web-design-guidelines`)**: Vercel-standard accessibility, focus state, typography, and performance compliance auditing.
5. **Awesome DESIGN.md (`awesome-design`)**: 70+ analyzed production design systems (Linear, Apple, Stripe, Vercel, Supabase, etc.) ready to be used or synced with StitchMCP.
6. **Playwright CLI (`playwright-cli`)**: Token-efficient browser automation, DOM snapshotting, visual verification, and UI testing via CLI.

## Customization Locations
- Skills: `.agents/skills/`
- Plugins: `.agents/plugins/`
- Rules: `.agents/rules/`
- MCP Server Config: `.agents/mcp_config.json`

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
