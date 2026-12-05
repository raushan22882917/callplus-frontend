/* Words and example data for the landing page. Mostly carried over from the v4 scroll story; the
   example calls are illustrations of the product, not real customers. */

import {
  BedDouble,
  BookOpen,
  CalendarCheck,
  FlaskConical,
  Home as HomeIcon,
  IndianRupee,
  MessageCircle,
  PhoneCall,
  Scissors,
  ShoppingBag,
  Stethoscope,
  UtensilsCrossed,
  Wrench,
  type LucideIcon,
} from "lucide-react"

export const MENU = [
  { href: "/pricing", label: "Pricing" },
  { href: "/docs", label: "API docs" },
  { href: "/answers", label: "Answers" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
]

/** Example call results for the hero ticker. Shown with an "Example" label: not real customers. */
export const LIVE_EVENTS: { who: string; what: string; icon: LucideIcon }[] = [
  { who: "Neha · Hindi", what: "Booked spa, tomorrow 2 pm", icon: CalendarCheck },
  { who: "Ravi · Tamil", what: "Table for 4 at 8 pm", icon: UtensilsCrossed },
  { who: "Priya · English", what: "WhatsApp confirmation sent", icon: MessageCircle },
  { who: "Arjun · Hinglish", what: "Callback set for 11 am", icon: PhoneCall },
  { who: "Meera · Marathi", what: "Demo class booked", icon: BookOpen },
  { who: "Kabir · Bengali", what: "Lab pickup at 7 am", icon: FlaskConical },
]

export const LANGUAGES = [
  { native: "हिन्दी", name: "Hindi" },
  { native: "English", name: "English" },
  { native: "বাংলা", name: "Bengali" },
  { native: "தமிழ்", name: "Tamil" },
  { native: "తెలుగు", name: "Telugu" },
  { native: "ಕನ್ನಡ", name: "Kannada" },
  { native: "മലയാളം", name: "Malayalam" },
  { native: "मराठी", name: "Marathi" },
  { native: "ગુજરાતી", name: "Gujarati" },
  { native: "ਪੰਜਾਬੀ", name: "Punjabi" },
  { native: "ଓଡ଼ିଆ", name: "Odia" },
]

export const CHANNELS = [
  "Phone calls",
  "WhatsApp",
  "Website calls",
  "Email",
  "SMS",
  "+91 numbers",
  "Appointments",
  "Tickets",
  "CRM leads",
  "Campaigns",
  "Razorpay",
  "Webhooks",
  "REST API",
]

export type Agent = { role: string; does: string; tags: string[]; badge?: string; icon: LucideIcon; line: string; tint: string; cats: string[] }

export const AGENTS: Agent[] = [
  { role: "Clinic receptionist", does: "Books visits, answers fees and timings", tags: ["Hindi", "Bookings", "Reminders"], badge: "Popular", icon: Stethoscope, line: "Dr. Mehta, 5 pm?", tint: "#2b84ff", cats: ["Popular", "Health"] },
  { role: "Salon front desk", does: "Takes spa, hair and nail bookings", tags: ["Hinglish", "WhatsApp", "Bookings"], badge: "Hot", icon: Scissors, line: "Spa kal 2 baje?", tint: "#ec4899", cats: ["Popular", "Services"] },
  { role: "Property enquiry agent", does: "Qualifies buyers and fixes site visits", tags: ["Leads", "Callbacks"], badge: "Trending", icon: HomeIcon, line: "2 BHK, site visit Sat", tint: "#f59e0b", cats: ["Popular", "Real estate"] },
  { role: "Admissions counsellor", does: "Explains courses and fees, books demos", tags: ["Marathi", "Leads"], icon: BookOpen, line: "Demo class booked", tint: "#8b5cf6", cats: ["Education"] },
  { role: "Restaurant order taker", does: "Takes table bookings and order calls", tags: ["Tamil", "Bookings"], badge: "Hot", icon: UtensilsCrossed, line: "Table for 4, 8 pm", tint: "#ef4444", cats: ["Popular", "Food"] },
  { role: "D2C support desk", does: "Order status, returns and store hours, with a ticket when a person must step in", tags: ["Tickets", "WhatsApp"], icon: ShoppingBag, line: "Order ships today", tint: "#10b981", cats: ["Popular", "Retail"] },
  { role: "Diagnostics lab desk", does: "Test prices, home sample pickups", tags: ["Bengali", "Bookings"], icon: FlaskConical, line: "Pickup at 7 am", tint: "#06b6d4", cats: ["Health"] },
  { role: "Payment reminder caller", does: "Polite dues reminders with a pay link", tags: ["Campaigns", "Razorpay"], badge: "New", icon: IndianRupee, line: "Pay link sent", tint: "#22c55e", cats: ["Popular", "Finance"] },
  { role: "Service booking agent", does: "AC, appliance and repair visits", tags: ["Telugu", "Bookings"], icon: Wrench, line: "Technician at 11", tint: "#f97316", cats: ["Services"] },
  { role: "Hotel reservations", does: "Room availability and check-in help", tags: ["English", "Bookings"], icon: BedDouble, line: "Deluxe room, 2 nights", tint: "#0ea5e9", cats: ["Food", "Services"] },
]

export const CATEGORIES = ["Popular", "Health", "Services", "Real estate", "Education", "Food", "Retail", "Finance"]

export const STEPS = [
  { title: "Connect a number.", note: "Request a +91 number from CallPlus on a paid plan, or connect a line you already have." },
  { title: "Teach your agent.", note: "Your services, prices and timings, in plain words. Pick a voice and language." },
  { title: "Test it in your browser.", note: "Talk to it before any customer does, with every reply timed." },
  { title: "Go live, day and night.", note: "Every call answered, summarised and followed up." },
]

export const LIVE_CALLS = [
  { who: "Neha S.", what: "Booked spa, Sat 2 pm", lang: "Hindi", live: true },
  { who: "+91 98•• ••3210", what: "Asked about hair colour price", lang: "English" },
  { who: "Arjun K.", what: "Callback tomorrow 11 am", lang: "Hinglish" },
  { who: "+91 70•• ••1180", what: "Cancelled Tuesday visit", lang: "Marathi" },
]

/** The quotable answer near the top of the page (id="what-is-callplus"). Facts match lib/faq-data. */
export const WHAT_IS =
  "CallPlus, by Autobot360, is an AI receptionist for Indian businesses: clinics, salons, coaching centres, property teams and shops. It answers phone calls and WhatsApp day and night, understands 22 Indian languages and English, and speaks English and 10 Indian languages aloud. It books appointments, sends the WhatsApp confirmation, calls people back at the time they ask, and rings your team with the full transcript when a question needs a person."

/** Homepage FAQ. Every answer is taken from lib/faq-data.ts or lib/rates.ts; nothing new is claimed. */
export const HOME_FAQ = [
  { q: "What is CallPlus?", a: "CallPlus is Autobot360's AI receptionist. It answers phone calls and WhatsApp messages, books appointments, follows up, and calls people back when they ask. It is not callplus.in." },
  { q: "Which languages does the AI receptionist speak?", a: "It understands 22 Indian languages and English. It speaks English and 10 Indian languages aloud: Hindi, Bengali, Tamil, Telugu, Kannada, Malayalam, Marathi, Gujarati, Punjabi and Odia. For the others, such as Nepali, Urdu and Assamese, it still understands the caller and answers with the nearest voice." },
  { q: "How much does CallPlus cost?", a: "Start free with 10 AI minutes and no card. Monthly plans start at ₹2,999. Or pay for what you use from a prepaid wallet: someone calling your number is ₹3.25 to ₹4 a minute, calling out is ₹3.75 to ₹5, WhatsApp is ₹1.50 a message and email ₹0.20. Prices exclude 18% GST." },
  { q: "What happens when the AI cannot solve a call?", a: "Your team's phones ring. The first person to answer gets the full transcript, so the caller never has to repeat themselves." },
  { q: "Can callers interrupt it?", a: "Yes. It stops, listens and answers, like a person would." },
  { q: "Can it call people back later?", a: "Yes. If someone says “call me in 5 minutes”, it calls at that time and tries again if nobody answers." },
  { q: "Which channels does it cover?", a: "Phone calls, WhatsApp, SMS, email, web chat and web forms, all in one inbox." },
  { q: "Is our data private?", a: "Every workspace is isolated. Call recording is off until you turn it on, and you can pause an agent or a campaign with one click." },
]
