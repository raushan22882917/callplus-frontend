/**
 * Quick start: turns "this is what my business does and these are my facts" into the three things a
 * workspace needs before it can answer calls: its industry on the business profile, a ready-made agent,
 * and a first knowledge document. Pure functions only, so the wizard can show exactly what it is about to
 * create and a failed step can be retried without redoing the others.
 */
import { AGENT_TEMPLATES, buildTemplateAgent, type AgentTemplate } from "./agent-gallery"

/** The longest facts text accepted, so one paste cannot become an oversized document. */
export const MAX_FACTS_CHARS = 10_000

export interface QuickStartInput {
  template: AgentTemplate
  business: string
  facts: string
  /** Names the workspace's agents already use; agent names must be unique per workspace. */
  existingAgentNames: string[]
}

export interface QuickStartPlan {
  industry: string
  agent: {
    name: string
    description: string
    /** Always a draft: the owner tries it in the test tab before any caller reaches it. */
    status: "draft"
    language: string
    voice: string
    greeting: string
    system_prompt: string
  }
  /** Null when the owner typed no facts; the checklist then still asks for knowledge. */
  knowledge: { title: string; content: string } | null
}

/** The agent name, made unique among the names already taken ("Riya", "Riya 2", "Riya 3"). */
export function uniqueAgentName(base: string, existing: string[]): string {
  const taken = new Set(existing.map((n) => n.trim().toLowerCase()))
  if (!taken.has(base.trim().toLowerCase())) return base
  for (let i = 2; i < 100; i++) if (!taken.has(`${base} ${i}`.toLowerCase())) return `${base} ${i}`
  return `${base} ${Date.now()}`
}

export function quickStartPlan({ template, business, facts, existingAgentNames }: QuickStartInput): QuickStartPlan {
  const name = business.trim()
  const built = buildTemplateAgent(template, name)
  const text = facts.trim().slice(0, MAX_FACTS_CHARS)
  return {
    industry: template.label.slice(0, 100),
    agent: {
      name: uniqueAgentName(built.name, existingAgentNames),
      description: built.description,
      status: "draft",
      language: built.language,
      voice: built.voice,
      greeting: built.greeting,
      system_prompt: built.systemPrompt,
    },
    knowledge: text ? { title: `About ${name || "the business"}`, content: `${name || "The business"}\n\n${text}` } : null,
  }
}

/** Searches the ready-made agents by what they do, so "dentist" finds the dental clinic. */
export function searchTemplates(query: string, templates: AgentTemplate[] = AGENT_TEMPLATES): AgentTemplate[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  if (words.length === 0) return templates
  return templates.filter((t) => {
    const hay = `${t.label} ${t.summary} ${t.role} ${t.id.replace(/-/g, " ")}`.toLowerCase()
    return words.every((w) => hay.includes(w))
  })
}

/** What to type in the facts box: the things this kind of agent needs to look up, as a starting outline. */
export function factsOutline(template: AgentTemplate): string {
  return template.teach.map((t) => `${t}: `).join("\n")
}
