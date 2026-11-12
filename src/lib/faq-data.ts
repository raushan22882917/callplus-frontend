import type { FaqGroup } from "@/lib/seo"

export const FAQS: FaqGroup[] = [
  { group: "About", items: [
    ["What is CallPlus?", "CallPlus is Autobot360's AI receptionist at callplus.autobot360.com. It answers phone calls and WhatsApp messages, books appointments, follows up, and calls people back when they ask. It is not callplus.in."],
    ["How much does CallPlus cost?", "You buy credits. 1 credit is ₹1, and it never expires. In India a browser call or your own Exotel number is 2.50 credits a minute, someone calling your number is 4 to 5, and calling an Indian mobile is 8 to 9. A call to another country is 17.50 credits a minute, the same for every country. WhatsApp is 1.50 credits a message, SMS 0.75 and email 0.20. Monthly plans start at ₹2,999. You can start free with 10 AI minutes and no card. Prices exclude GST."],
    ["Which channels does it cover?", "Phone calls, WhatsApp, SMS, email, web chat and web forms, all in one inbox."],
  ] },
  { group: "Calls", items: [
    ["Can callers interrupt it?", "Yes. It stops, listens and answers, like a person would."],
    ["What if the AI cannot solve it?", "Your team's phones ring. The first to answer gets the full transcript."],
    ["Can it call people back later?", "Yes. If someone says “call me in 5 minutes”, it calls at that time and tries again if nobody answers."],
  ] },
  { group: "Setup", items: [
    ["Do we need to buy numbers from you?", "No. Bring your own Twilio or Exotel number, or get one in the dashboard."],
    ["How does it know our business?", "You upload your prices, timings and policies. It answers from them."],
    ["Does it work in Indian languages?", "It hears 22 Indian languages and English. It speaks 11 of them aloud. For the others, such as Nepali, Urdu and Assamese, it still understands the caller and answers with the nearest voice."],
  ] },
  { group: "Privacy", items: [
    ["Is our data private?", "Every workspace is isolated. Call recording is off until you turn it on."],
    ["Can we stop it any time?", "Yes. You can pause an agent or a campaign with one click."],
  ] },
]

