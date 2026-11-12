/**
 * Ready-made starting points. They hold no facts about the business: anything only the owner knows (the offer, a
 * date, a link) is a [bracketed blank], and the email check refuses to pass a message that still has one.
 */
export interface StarterTemplate {
  id: string
  category: "Reminders" | "Follow-up" | "Promotions" | "Welcome" | "Greetings" | "Re-engage"
  name: string
  subject: string
  body: string
}

export const STARTER_TEMPLATES: StarterTemplate[] = [
  {
    id: "appointment-reminder",
    category: "Reminders",
    name: "Appointment reminder",
    subject: "Your visit is coming up, {{first_name}}",
    body: "Hi {{first_name}},\n\nA quick reminder about your appointment on [date] at [time].\n\nIf you need to move it, just reply to this email and we will find another time that suits you.\n\nSee you soon!",
  },
  {
    id: "thank-you",
    category: "Follow-up",
    name: "Thank you after a visit",
    subject: "Thank you for visiting, {{first_name}}",
    body: "Hi {{first_name}},\n\nThank you for coming in. It was a pleasure to see you, and we hope you are happy with how everything went.\n\nIf there is anything we can do better, reply to this email and tell us. We read every message.\n\nWhen you are ready for your next visit, we would love to have you back.",
  },
  {
    id: "review-request",
    category: "Follow-up",
    name: "Ask for a review",
    subject: "How was your visit, {{first_name}}?",
    body: "Hi {{first_name}},\n\nThank you for choosing us. If you have a minute, we would really appreciate a short review: [link to your review page]\n\nIt helps other people find us, and it tells us what to keep doing.\n\nThank you!",
  },
  {
    id: "new-offer",
    category: "Promotions",
    name: "New offer",
    subject: "Something new for you, {{first_name}}",
    body: "Hi {{first_name}},\n\nWe have a new offer for our customers: [describe the offer].\n\nIt is available until [end date]. To take it up, reply to this email or book here: [link]\n\nWe hope to see you soon.",
  },
  {
    id: "event-invite",
    category: "Promotions",
    name: "Event invitation",
    subject: "You are invited, {{first_name}}",
    body: "Hi {{first_name}},\n\nWe are hosting [event name] on [date] at [place], and we would love you to join us.\n\n[One line on what to expect.]\n\nReply to this email to save your place.",
  },
  {
    id: "welcome",
    category: "Welcome",
    name: "Welcome a new customer",
    subject: "Welcome, {{first_name}}",
    body: "Hi {{first_name}},\n\nWelcome, and thank you for choosing us.\n\nHere is what you can do next: [the first step you want them to take].\n\nIf you have any questions at all, reply to this email and a real person will answer.",
  },
  {
    id: "festival-greeting",
    category: "Greetings",
    name: "Festival greeting",
    subject: "Warm wishes from all of us",
    body: "Dear {{first_name}},\n\nWishing you and your family a joyful [festival name]. Thank you for being part of our community this year.\n\nWith warm wishes,\nEveryone at [your business name]",
  },
  {
    id: "win-back",
    category: "Re-engage",
    name: "We miss you",
    subject: "It has been a while, {{first_name}}",
    body: "Hi {{first_name}},\n\nWe noticed it has been a while since your last visit, and we would love to see you again.\n\nIf there is anything that kept you away, reply and tell us. We would like to put it right.\n\nWhenever you are ready, we are here.",
  },
]

export const STARTER_CATEGORIES = ["All", ...Array.from(new Set(STARTER_TEMPLATES.map((t) => t.category)))] as const

/** Fills the sample person into a message so a card shows what a customer would read. */
export function previewText(text: string, name = "Priya Sharma"): string {
  return text
    .replaceAll("{{name}}", name)
    .replaceAll("{{first_name}}", name.split(" ")[0])
    .replaceAll("{{email}}", "priya@example.com")
    .replaceAll("{{phone}}", "+919876543210")
}

/** The [bracketed] blanks still left in a message. */
export function blanksLeft(text: string): string[] {
  return Array.from(new Set(text.match(/\[[^\]\n]{2,60}\]/g) ?? []))
}
