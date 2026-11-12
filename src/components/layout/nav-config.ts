import {
  BarChart3,
  Bot,
  CalendarDays,
  Code2,
  CreditCard,
  Crown,
  Gauge,
  GitBranch,
  Hash,
  Headset,
  Inbox,
  Kanban,
  LayoutTemplate,
  LayoutDashboard,
  Mail,
  Megaphone,
  MessageSquare,
  MessageSquareText,
  Network,
  PhoneCall,
  PhoneMissed,
  PhoneOutgoing,
  Puzzle,
  Radio,
  Receipt,
  ScrollText,
  Server,
  Settings,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Ticket,
  Timer,
  UserCheck,
  Users,
  Wallet,
  BellRing,
  Waypoints,
} from "lucide-react"
import type { NavItem, NavSection } from "./sidebar-nav"
import type { ProductId } from "./product-nav"

/**
 * Pages for one sidebar at a time. A row with children is a menu: it opens in place,
 * and when the sidebar is collapsed that same menu opens beside the icon.
 */
export const sectionsByProduct: Record<ProductId, NavSection[]> = {
  calls: [
    {
      title: "Main",
      items: [
        { title: "Dashboard", href: "/dashboard", icon: LayoutDashboard, permission: "analytics.read" },
        {
          title: "Conversations",
          icon: Inbox,
          children: [
            { title: "Inbox", href: "/inbox", icon: Inbox, permission: "conversations.read" },
            { title: "Calls", href: "/calls", icon: PhoneCall, permission: "calls.read" },
            { title: "Live calls", href: "/live", icon: Radio, permission: "calls.read" },
            { title: "Agent console", href: "/workspace", icon: Headset, permission: "conversations.manage" },
            { title: "Missed calls", href: "/channels/missed", icon: PhoneMissed, permission: "calls.read" },
            { title: "Tickets", href: "/tickets", icon: Ticket, permission: "tickets.read" },
            { title: "Customers", href: "/customers", icon: Users, permission: "customers.read" },
          ],
        },
        {
          title: "Automation",
          icon: GitBranch,
          children: [
            { title: "AI agents", href: "/agents", icon: Bot, permission: "agents.read" },
            { title: "Voice campaigns", href: "/campaigns?channel=voice", icon: Megaphone, permission: "campaigns.read" },
            { title: "Automations", href: "/workflows", icon: GitBranch, permission: "workflows.read" },
            { title: "Guardrails", href: "/guardrails", icon: ShieldCheck, permission: "agents.read" },
            { title: "Insights", href: "/insights", icon: BarChart3, permission: "analytics.read" },
          ],
        },
        {
          title: "Lines",
          icon: Hash,
          children: [
            { title: "Phone numbers", href: "/phone-numbers", icon: Hash, permission: "agents.read" },
            { title: "Channels", href: "/channels", icon: Waypoints, permission: "settings.manage" },
            { title: "Chat widget", href: "/channels/widget", icon: LayoutTemplate, permission: "settings.manage" },
          ],
        },
        {
          title: "Telephony",
          icon: PhoneOutgoing,
          children: [
            { title: "IVR menus", href: "/telephony/ivr", icon: Network, permission: "agents.read" },
            { title: "Queues and routing", href: "/telephony/queues", icon: Users, permission: "agents.read" },
            { title: "Dialer", href: "/telephony/dialer", icon: PhoneOutgoing, permission: "campaigns.read" },
            { title: "SIP trunks", href: "/telephony/sip", icon: Server, permission: "agents.read" },
          ],
        },
        {
          title: "Business",
          icon: Kanban,
          children: [
            { title: "CRM", href: "/crm", icon: Kanban, permission: "customers.read" },
            { title: "Chat leads", href: "/crm/chat-leads", icon: MessageSquareText, permission: "customers.read" },
            { title: "Appointments", href: "/operations/appointments", icon: CalendarDays, permission: "customers.read" },
            { title: "Follow-ups", href: "/operations/follow-ups", icon: BellRing, permission: "customers.read" },
            { title: "Collections", href: "/operations/collections", icon: Wallet, permission: "payments.read" },
            { title: "SLA", href: "/operations/sla", icon: Timer, permission: "tickets.read" },
          ],
        },
      ],
    },
    {
      title: "Account",
      items: [
        { title: "Team", href: "/team", icon: UserCheck, permission: "users.read" },
        { title: "Blocklist", href: "/blocklist", icon: ShieldAlert, permission: "calls.read" },
        {
          title: "Billing",
          icon: Receipt,
          children: [
            { title: "Plan and invoices", href: "/billing", icon: Receipt, permission: "billing.manage" },
            { title: "Usage and pricing", href: "/billing/usage", icon: Gauge, permission: "billing.manage" },
            { title: "Costs and limits", href: "/settings/costs", icon: Wallet, permission: "analytics.read" },
            { title: "Payments", href: "/payments", icon: CreditCard, permission: "payments.read" },
          ],
        },
        { title: "API and webhooks", href: "/developers", icon: Code2, permission: "integrations.manage" },
        { title: "Integrations", href: "/integrations", icon: Puzzle, permission: "integrations.read" },
        { title: "Audit log", href: "/audit-log", icon: ScrollText, permission: "audit.read" },
        { title: "Platform admin", href: "/admin", icon: Crown, permission: "platform.admin" },
        {
          title: "Settings",
          icon: Settings,
          children: [
            { title: "Workspace", href: "/settings", icon: Settings, permission: "settings.manage" },
            { title: "Notifications", href: "/settings/notifications", icon: BellRing, permission: "settings.manage" },
            { title: "Security", href: "/settings/security", icon: Shield, permission: "settings.manage" },
            { title: "Privacy (DPDP)", href: "/settings/privacy", icon: ShieldCheck, permission: "settings.manage" },
          ],
        },
      ],
    },
  ],
  email: [
    {
      title: "Main",
      items: [
        {
          title: "Dashboard",
          icon: LayoutDashboard,
          children: [
            { title: "Overview", href: "/email/home", icon: LayoutDashboard, permission: "campaigns.read" },
            { title: "Calendar", href: "/email/calendar", icon: CalendarDays, permission: "campaigns.read" },
            { title: "Reports", href: "/email/analytics", icon: BarChart3, permission: "campaigns.read" },
          ],
        },
        { title: "Campaigns", href: "/campaigns?channel=email", icon: Megaphone, permission: "campaigns.read" },
        { title: "Autopilot", href: "/email/autopilot", icon: Bot, permission: "campaigns.read" },
        { title: "Inbox", href: "/inbox?channel=email", icon: Inbox, permission: "conversations.read" },
        { title: "Contacts", href: "/email/audience", icon: Users, permission: "customers.read" },
        { title: "Automations", href: "/workflows", icon: GitBranch, permission: "workflows.read" },
        { title: "Templates", href: "/email/templates", icon: LayoutTemplate, permission: "campaigns.read" },
        { title: "Forms", href: "/email/forms", icon: LayoutTemplate, permission: "customers.read" },
      ],
    },
    {
      title: "Sending",
      items: [
        {
          title: "Mailbox",
          icon: Mail,
          children: [
            { title: "Transactional", href: "/email/transactional", icon: Mail, permission: "analytics.read" },
            { title: "Connected mailbox", href: "/email", icon: Mail, permission: "campaigns.read" },
            { title: "Deliverability", href: "/email/deliverability", icon: ShieldCheck, permission: "campaigns.read" },
            { title: "Opt-outs and consent", href: "/email/opt-outs", icon: ShieldAlert, permission: "campaigns.read" },
            { title: "Sending domain", href: "/email/domain", icon: Hash, permission: "campaigns.read" },
          ],
        },
      ],
    },
    {
      title: "Account",
      items: [
        { title: "Team", href: "/team", icon: UserCheck, permission: "users.read" },
        { title: "Integrations", href: "/integrations", icon: Puzzle, permission: "integrations.read" },
        { title: "Billing", href: "/billing", icon: Receipt, permission: "billing.manage" },
        { title: "Settings", href: "/settings", icon: Settings, permission: "settings.manage" },
      ],
    },
  ],
  whatsapp: [
    {
      title: "Main",
      items: [
        {
          title: "Dashboard",
          icon: LayoutDashboard,
          children: [
            { title: "Overview", href: "/whatsapp/home", icon: LayoutDashboard, permission: "campaigns.read" },
            { title: "Appointments", href: "/whatsapp/calendar", icon: CalendarDays, permission: "campaigns.read" },
            { title: "Reports", href: "/whatsapp/analytics", icon: BarChart3, permission: "campaigns.read" },
          ],
        },
        { title: "Inbox", href: "/inbox?channel=whatsapp", icon: MessageSquare, permission: "conversations.read" },
        { title: "Contacts", href: "/whatsapp/contacts", icon: Users, permission: "customers.read" },
        { title: "Campaigns", href: "/campaigns?channel=whatsapp", icon: Megaphone, permission: "campaigns.read" },
        { title: "Automations", href: "/workflows", icon: GitBranch, permission: "workflows.read" },
        { title: "AI agents", href: "/agents", icon: Bot, permission: "agents.read" },
        { title: "Templates", href: "/whatsapp/templates", icon: LayoutTemplate, permission: "conversations.read" },
      ],
    },
    {
      title: "Setup",
      items: [
        {
          title: "Account",
          icon: Settings,
          children: [
            { title: "WhatsApp number", href: "/whatsapp", icon: Hash, permission: "conversations.read" },
            { title: "Team", href: "/team", icon: UserCheck, permission: "users.read" },
            { title: "Integrations", href: "/integrations", icon: Puzzle, permission: "integrations.read" },
            { title: "Billing", href: "/billing", icon: Receipt, permission: "billing.manage" },
            { title: "Settings", href: "/settings", icon: Settings, permission: "settings.manage" },
          ],
        },
      ],
    },
  ],
}

/** Every page search can open. The same address is listed once, from the first sidebar that has it. */
export function allNavigationSections(): NavSection[] {
  const seen = new Set<string>()
  const sections: NavSection[] = []
  for (const section of [...sectionsByProduct.calls, ...sectionsByProduct.email, ...sectionsByProduct.whatsapp]) {
    const items: NavItem[] = section.items.flatMap((item): NavItem[] => {
      if (item.children === undefined) {
        if (seen.has(item.href)) return []
        seen.add(item.href)
        return [item]
      }
      const children = item.children.filter((child) => {
        if (seen.has(child.href)) return false
        seen.add(child.href)
        return true
      })
      return children.length > 0 ? [{ title: item.title, icon: item.icon, children }] : []
    })
    if (items.length > 0) sections.push({ ...section, items })
  }
  return sections
}
