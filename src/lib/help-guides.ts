/**
 * Plain-language guide for every page: what it is for, how to connect what it needs,
 * and where a person gets each credential. Looked up by the longest matching path,
 * so a new page without its own entry still shows its section's guide.
 */
export interface HelpStep {
  text: string
  /** Where to click or go, shown as a link. */
  link?: { label: string; href: string }
}
export interface HelpCredential {
  name: string
  /** Where to find it, in plain words. */
  where: string
  link?: { label: string; href: string }
}
export interface HelpGuide {
  title: string
  about: string
  steps?: HelpStep[]
  credentials?: HelpCredential[]
  tips?: string[]
}

const TWILIO = { label: "Open Twilio Console", href: "https://console.twilio.com" }
const META = { label: "Open Meta for Developers", href: "https://developers.facebook.com/apps" }
const RAZORPAY = { label: "Open Razorpay Dashboard", href: "https://dashboard.razorpay.com/app/website-app-settings/api-keys" }

const EXOTEL = { label: "Open Exotel", href: "https://my.exotel.com" }

const exotelCreds: HelpCredential[] = [
  { name: "Exotel Account SID", where: "Exotel → Developer Settings → API Settings, at the top (for example mycompany1).", link: EXOTEL },
  { name: "Region", where: "Same page, “Account region”: Singapore or Mumbai. Pick the same one here." },
  { name: "API key", where: "Same page, in the table under “API key (username)”. Press Create API key if there is none." },
  { name: "API token", where: "Same table, “API token (password)”. Click the eye icon to show it. Never share it in chat or email." },
]

const twilioCreds: HelpCredential[] = [
  { name: "Account SID", where: "Twilio Console home page, under “Account Info”. Starts with AC.", link: TWILIO },
  { name: "Auth Token", where: "Same place. Click the eye icon to show it. Keep it private; never share it in chat or email." },
]

export const helpGuides: Record<string, HelpGuide> = {
  "/dashboard": {
    title: "Dashboard",
    about: "A quick view of how your calls and chats are going today: volume, answered vs. missed, and what needs attention.",
    steps: [
      { text: "If it looks empty, you have not received any calls or chats yet. Connect a phone number first.", link: { label: "Phone numbers", href: "/phone-numbers" } },
      { text: "Then create an AI agent so calls get answered.", link: { label: "AI agents", href: "/agents" } },
    ],
  },
  "/inbox": {
    title: "Inbox",
    about: "Every conversation from calls, WhatsApp, website chat, SMS and email in one list. Reply, assign to a teammate or take over from the AI.",
    steps: [
      { text: "Messages appear after you connect a channel (WhatsApp, website chat, phone).", link: { label: "Channels", href: "/channels" } },
      { text: "Press “Take over” on a conversation to stop the AI and reply yourself. Hand it back when you are done." },
    ],
  },
  "/calls": {
    title: "Calls",
    about: "All inbound and outbound calls with recordings, transcripts and summaries. You can also place a test call from here.",
    steps: [
      { text: "To receive calls you need a phone number connected from Twilio.", link: { label: "Phone numbers", href: "/phone-numbers" } },
      { text: "To call out, save your Twilio details first.", link: { label: "Integrations", href: "/integrations" } },
      { text: "Always write the phone number with the country code, like +919876543210." },
    ],
    credentials: twilioCreds,
    tips: ["Your wallet pays for each minute. If calls are refused, check your balance.", "Callers are told it is an AI and, if recording is on, that the call may be recorded."],
  },
  "/live": { title: "Live calls", about: "Calls happening right now. Listen in, whisper to the AI, or step in and take over.", tips: ["Nothing shows here unless a call is in progress."] },
  "/workspace": { title: "Agent console", about: "The workspace for your human team: the conversations waiting for a person, with customer history beside each.", tips: ["A conversation lands here when the AI hands it off or when the customer asks for a person."] },
  "/channels/missed": { title: "Missed calls", about: "Calls nobody answered. Call back, or let the AI follow up automatically.", tips: ["Set business hours so the AI knows when to answer."] },
  "/tickets": { title: "Tickets", about: "Issues that need follow-up. Tickets can be created from a call, a chat or by hand, with an owner and a due time.", steps: [{ text: "Set response times (SLA) under Operations if you want overdue alerts.", link: { label: "SLA", href: "/operations/sla" } }] },
  "/customers": { title: "Customers", about: "Everyone who has called or chatted with you, with their full history. You can import or add people by hand.", tips: ["Phone numbers need the country code, like +919876543210.", "A customer can ask for their data to be deleted. Handle that under Settings → Privacy."] },
  "/agents": {
    title: "AI agents",
    about: "An agent is the AI that answers for you. You give it a name, a voice, a language, instructions and the knowledge it may use.",
    steps: [
      { text: "Click New agent, choose a voice and language, and write what it should do in simple sentences." },
      { text: "Add your documents or website so it answers with your facts.", link: { label: "Knowledge", href: "/guardrails" } },
      { text: "Link the agent to a phone number so it answers that number.", link: { label: "Phone numbers", href: "/phone-numbers" } },
    ],
    tips: [
      "Eleven languages are spoken aloud. The other twelve are still understood, and the phone uses the nearest voice.",
      "CallPlus Sarvam is included: those minutes come out of your plan. Your own key means you pay Sarvam and CallPlus does not charge them.",
    ],
  },
  "/guardrails": {
    title: "Knowledge and safety rules",
    about: "Upload documents or add your website so the AI answers with your real information, and set rules for what it must never say or do.",
    steps: [
      { text: "Upload a PDF, Word or text file, or paste your website address. Pages are read and kept up to date weekly." },
      { text: "Ask a test question to see which source the answer came from." },
    ],
    tips: ["Only public website addresses can be read. Private or login-only pages are skipped."],
  },
  "/phone-numbers": {
    title: "Phone numbers",
    about: "The numbers your customers call. For India, use an Exotel number (+91). Twilio works too, mainly for numbers outside India.",
    steps: [
      { text: "India (easiest): open an Exotel account, complete its KYC and get a number (ExoPhone).", link: EXOTEL },
      { text: "Connect Exotel under Integrations, copy the stream address it gives you, and paste it into a Voicebot step in your Exotel flow.", link: { label: "Integrations", href: "/integrations" } },
      { text: "Come back here, press “Use my own number”, choose Exotel (India), enter the number and pick the AI agent." },
      { text: "Twilio instead: create a Twilio account and add credit.", link: TWILIO },
      { text: "For Twilio, buy a number in Twilio (Phone Numbers → Buy a number). Twilio doesn’t sell normal Indian numbers without a company document bundle." },
      { text: "Come back here and save your Account SID and Auth Token under Integrations.", link: { label: "Integrations", href: "/integrations" } },
      { text: "Press Import or Add number and pick the number. CallPlus sets up the call addresses for you." },
    ],
    credentials: [...exotelCreds, ...twilioCreds],
    tips: ["Write numbers with the country code, like +919876543210.", "Never type your Exotel or Twilio details into any other website or send them in chat.", "Calls to an Exotel number can’t be transferred to a person yet; the AI can still take messages and create tickets."],
  },
  "/integrations": {
    title: "Integrations",
    about: "Connect the outside services your workspace uses. Each client keeps their own keys; they are stored encrypted.",
    steps: [
      { text: "Indian phone numbers: connect Exotel with its API key and token. We then give you a private address to paste into your Exotel flow." },
      { text: "Phone calls and SMS outside India: paste your Twilio Account SID and Auth Token." },
      { text: "WhatsApp: use the WhatsApp page; it walks you through Meta.", link: { label: "WhatsApp", href: "/whatsapp" } },
      { text: "Payments: add your Razorpay keys on the Payments page.", link: { label: "Payments", href: "/payments" } },
    ],
    credentials: [
      ...exotelCreds,
      ...twilioCreds,
      { name: "Voice AI key (only if you bring your own)", where: "From your Sarvam AI account, API keys page. Skip this to use CallPlus's key, which is billed as plan minutes.", link: { label: "Open Sarvam dashboard", href: "https://dashboard.sarvam.ai" } },
    ],
    tips: ["After saving, the page tells you if the details work. If not, copy them again without extra spaces."],
  },
  "/whatsapp": {
    title: "WhatsApp",
    about: "Reply to customers on WhatsApp with the AI and your team, and send approved message templates.",
    steps: [
      { text: "Easiest: press “Connect WhatsApp with Facebook”, log in, and confirm the SMS code. No keys to copy." },
      { text: "Manual way (if the button is not shown): create an app in Meta, add WhatsApp, then copy the three values below.", link: META },
      { text: "Use a number that is not already on the WhatsApp app, or remove it from there first." },
    ],
    credentials: [
      { name: "Phone number ID", where: "Meta app → WhatsApp → API Setup. Shown under the sending number.", link: META },
      { name: "Business account ID", where: "Same page, next to the phone number ID." },
      { name: "Access token (permanent)", where: "Meta Business Settings → Users → System users → add a user → Generate token with whatsapp_business_messaging permission. The temporary token on API Setup expires in 24 hours." },
    ],
    tips: ["Business-started chats need an approved template. Customers can message you freely for 24 hours after they write."],
  },
  "/whatsapp/templates": { title: "WhatsApp templates", about: "Pre-approved messages you can send to start a chat. Meta reviews each one, usually within minutes to a day.", tips: ["Keep them short, with {{1}} style blanks for names and dates. Do not include promotions in utility templates."] },
  "/email": { title: "Email mailbox", about: "The address CallPlus sends from and reads replies on. One mailbox per workspace.", steps: [{ text: "Sign in with Gmail or Microsoft, or enter the SMTP and IMAP details from your email host." }, { text: "Then open Email campaigns to write a message and choose who receives it.", link: { label: "Email campaigns", href: "/campaigns?channel=email" } }, { text: "Replies show up in the email inbox.", link: { label: "Email inbox", href: "/inbox?channel=email" } }], tips: ["Gmail and Microsoft need the app's sign-in redirect registered. SMTP passwords are stored encrypted."] },
  "/channels": { title: "Channels", about: "Where customers reach you: website chat, WhatsApp, SMS, email and phone. Turn each on or off here.", steps: [{ text: "Website chat: open Widget, set colours and allowed websites, then paste the one-line code before </body> on your site.", link: { label: "Website chat", href: "/channels/widget" } }] },
  "/channels/widget": { title: "Website chat widget", about: "A chat bubble for your website, answered by your AI agent from your knowledge base.", steps: [{ text: "Under Knowledge base, use documents you already have, paste text, upload a file, or give your website address. Each one is split into passages the chat can search." }, { text: "Turn a document off if website visitors should not be answered from it. Phone agents can still use it." }, { text: "Choose colours and the welcome message, then add your website address. Chat only works on listed sites." }, { text: "Copy the code snippet and paste it just before the closing </body> tag of your site." }], tips: ["Visitors see your privacy notice and must agree before chatting.", "Try a question on this page to see which passage the chat would use."] },
  "/channels/widget/setup": { title: "Widget setup", about: "A short wizard that creates the chat bubble and gives you the code.", steps: [{ text: "Follow the steps, then copy the code on the last screen into your website." }] },
  "/campaigns": { title: "Campaigns", about: "Outbound voice calls, WhatsApp templates, or email to a list of people, such as reminders or follow-ups.", steps: [{ text: "For email, connect Gmail, Microsoft, or your own SMTP and IMAP mailbox at the top of this page. Mail is sent from that address, and replies are checked every couple of minutes." }, { text: "Write the email yourself or press Write with AI. {{name}}, {{first_name}}, {{email}} and {{phone}} are filled in for each person." }, { text: "Add everyone with an email, or pick people, then launch. Turn on the email channel if you want the AI to answer replies." }], tips: ["Only contact people who agreed to hear from you.", "Each email counts against your plan's email allowance. Calls are charged to your wallet."] },
  "/blocklist": { title: "Do-not-call list", about: "Numbers that must never be called or messaged. People who withdraw consent are added automatically.", tips: ["Use the country code, like +919876543210."] },
  "/crm": { title: "CRM", about: "Track leads and deals from first contact to sale. Chat and call leads arrive here automatically.", tips: ["Drag deals between columns to update their stage."] },
  "/payments": {
    title: "Payments",
    about: "Send payment links to customers during or after a call, and see what has been paid.",
    steps: [
      { text: "Create a Razorpay account and finish its business verification.", link: { label: "Open Razorpay", href: "https://razorpay.com" } },
      { text: "In Razorpay open Account & Settings → API Keys → Generate key. Use Test keys first, then switch to Live." , link: RAZORPAY },
      { text: "Paste the Key ID and Key Secret into Integrations." },
    ],
    credentials: [
      { name: "Key ID", where: "Razorpay Dashboard → Account & Settings → API Keys. Starts with rzp_test_ or rzp_live_.", link: RAZORPAY },
      { name: "Key Secret", where: "Shown only once when you generate it. Save it somewhere safe; if lost, generate a new key." },
    ],
  },
  "/billing": {
    title: "Billing and wallet",
    about: "Your plan, your prepaid wallet and invoices. Calls and messages are charged from the wallet, per minute or per message.",
    steps: [{ text: "Press Add money, pick an amount from ₹100 to ₹50,000 and pay with UPI, card or netbanking. Bigger top-ups get lower rates." }, { text: "Download a GST invoice for any top-up from the history." }],
    tips: ["If the balance reaches zero, new calls are refused until you top up.", "Add your company name and GST number in billing details so invoices are correct."],
  },
  "/billing/usage": { title: "Usage", about: "Minutes and messages used and what they cost, by day.", tips: ["Use it to predict how much to keep in your wallet."] },
  "/insights": { title: "Insights", about: "What customers ask about, how happy they are and where calls go wrong.", tips: ["Results get better after about a week of real calls."] },
  "/insights/search": { title: "Search conversations", about: "Find any call or chat by what was said, not just by name or number.", tips: ["Try a topic like “refund” or “delivery date”."] },
  "/operations": { title: "Operations", about: "Appointments, follow-ups, collections and response-time rules.", steps: [{ text: "Add appointments by hand here, or let your AI agent book them when a caller asks." }, { text: "Callback requests from tickets, such as “today at 4 PM”, show on the appointments calendar at that time." }] },
  "/telephony/sip": { title: "SIP trunks", about: "Use your own phone provider instead of Twilio, or connect an office phone system.", steps: [{ text: "Ask your phone provider for the SIP details below, then add the trunk." }], credentials: [{ name: "SIP server address", where: "From your provider’s welcome email or portal, like sip.provider.com." }, { name: "Username and password", where: "Same place. These are not your website login." }, { name: "Allowed IP address", where: "Some providers need you to allow our server address. Ask us for it if requested." }] },
  "/telephony/ivr": { title: "Phone menu (IVR)", about: "“Press 1 for sales, 2 for support.” Build the menu callers hear before reaching the AI or a person.", tips: ["Forwarding numbers need the country code."] },
  "/telephony/queues": { title: "Call queues", about: "Where callers wait for a person, with the order and music they hear.", tips: ["Add team members first so there is someone to answer."] },
  "/telephony/dialer": { title: "Dialer", about: "Place calls from the browser using your microphone.", tips: ["Allow the microphone when your browser asks."] },
  "/team": { title: "Team", about: "Invite colleagues and choose what each person can see and do.", steps: [{ text: "Press Invite, enter their email and pick a role. They receive a link to set a password." }], tips: ["Give each person only the access they need. Keep at least two admins."] },
  "/developers": {
    title: "Developers",
    about: "For your technical team: API keys, webhooks and the MCP connection for other AI tools.",
    steps: [
      { text: "API key: press Create key, choose what it may do, and copy it now. It is shown only once." },
      { text: "Webhook: add the address on your server that should receive events. Check the signature on every request." },
    ],
    credentials: [{ name: "API key", where: "Created on this page. Send it as Authorization: Bearer <key>." }],
  },
  "/workflows": {
    title: "Automations",
    about: "Things that happen by themselves after a call or when a new customer appears, so you don’t have to remember.",
    steps: [
      { text: "Choose one of the ready-made automations, for example “Call back people who did not pick up”." },
      { text: "Answer the one question it asks (if any) and press Turn it on. You can switch it off any time." },
      { text: "Press “See what it did” on an automation to check that it has been working." },
    ],
    tips: ["Nothing here sends a message to your customers. Automations add tasks to your Tickets or notes to a customer’s profile.", "Start with just one. Add more when you are comfortable."],
  },  "/assistant": { title: "AI assistant", about: "Ask questions about your own data in plain language, like “how many calls did we miss yesterday?”." },
  "/audit-log": { title: "Audit log", about: "A record of who changed what and when, for security and for privacy rules.", tips: ["Keep these records for at least one year."] },
  "/settings": { title: "Settings", about: "Business hours, language, notifications and your workspace details.", tips: ["Set business hours first so the AI knows when to answer."] },
  "/settings/notifications": { title: "Notifications", about: "Choose which alerts you get and where (email or app).", steps: [{ text: "Email alerts work without any setup." }] },
  "/settings/costs": { title: "Spending limits", about: "Set a daily or monthly limit so spending never surprises you.", tips: ["When the limit is reached, calls stop until the next period or until you raise it."] },
  "/settings/security": { title: "Security", about: "Two-step sign-in, allowed IP addresses and how long data is kept.", steps: [{ text: "Turn on two-step sign-in: scan the QR code with Google Authenticator or a similar app and enter the 6-digit code." }], tips: ["Save the backup codes somewhere safe." ] },
  "/settings/privacy": { title: "Privacy (DPDP)", about: "Tools for India’s data-protection law: your privacy notice, consent records, people’s requests and breach log.", steps: [{ text: "Add a grievance officer (name and email). The notice is published at /privacy/your-workspace." }, { text: "Put that link in your website footer." }], tips: ["Answer requests within the due date shown. Overdue ones turn red."] },
  "/settings/privacy/requests": { title: "Privacy requests", about: "People asking to see, fix or delete their data. Confirm who they are first, then complete the request.", tips: ["Deleting also removes call recordings."] },
  "/settings/privacy/breaches": { title: "Breach register", about: "If personal data is lost or exposed, record it here at once. A 72-hour reporting clock starts.", tips: ["The page drafts the message to the people affected."] },
  "/admin": { title: "Platform admin", about: "For the platform owner only: all workspaces, plans and system health." },
}

/** Longest matching path wins, so /crm/leads/123 falls back to /crm. */
export function guideFor(pathname: string): HelpGuide | null {
  const clean = pathname.replace(/\/+$/, "") || "/"
  if (helpGuides[clean]) return helpGuides[clean]
  const parts = clean.split("/").filter(Boolean)
  while (parts.length) {
    const key = "/" + parts.join("/")
    if (helpGuides[key]) return helpGuides[key]
    parts.pop()
  }
  return null
}
