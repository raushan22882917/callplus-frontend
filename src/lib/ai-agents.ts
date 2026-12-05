/**
 * The public pages for the ready-made agents (/ai-agents and /ai-agents/[slug]). Each `role` matches
 * an entry in components/landing/v5/content.ts AGENTS, which carries the icon, colour and tags.
 *
 * Only claims CallPlus can stand behind are made here: the capabilities are the product's own
 * (booking, WhatsApp/SMS/email follow-up, callbacks, handoff with transcript, tickets, campaigns,
 * Razorpay pay links), and the languages and prices match lib/faq-data.ts and lib/rates.ts.
 * Sample conversations and names are illustrations and are shown with an "Example" label.
 */

export type Line = { who: "caller" | "agent"; text: string; gloss?: string; lang?: string }

export interface AgentPage {
  slug: string
  role: string
  /** The H1 and the search phrase the page is written for. */
  heading: string
  metaTitle: string
  /** At most ~155 characters. */
  description: string
  /** The quotable summary near the top of the page. */
  summary: string
  forWhom: string[]
  jobs: { title: string; body: string }[]
  callLanguage: string
  call: Line[]
  afterCall: string[]
  handoff: string[]
  teach: string[]
  faqs: { q: string; a: string }[]
}

export const AI_AGENTS_UPDATED = "2026-12-05"

export const AI_AGENT_PAGES: AgentPage[] = [
  {
    slug: "clinic-receptionist",
    role: "Clinic receptionist",
    heading: "AI receptionist for clinics",
    metaTitle: "AI Receptionist for Clinics in India: Book Patient Visits by Phone | CallPlus",
    description: "An AI receptionist that answers your clinic's calls day and night, books visits, answers fee and timing questions, and sends WhatsApp reminders.",
    summary:
      "The clinic receptionist answers every call to your clinic, day and night, in the patient's language. It tells callers the doctor's timings and consultation fees, books the visit into a free slot, sends the confirmation on WhatsApp and a reminder before the appointment. Anything medical goes straight to your staff, with the transcript.",
    forWhom: ["Single-doctor clinics", "Dental and eye clinics", "Physiotherapy centres", "Multi-speciality OPDs"],
    jobs: [
      { title: "Books, moves and cancels visits", body: "Offers the free slots for the doctor the patient asks for, and saves the booking. Rescheduling and cancelling work the same way." },
      { title: "Answers fees and timings", body: "Consultation fees, OPD hours, which doctor sits on which day, and how to reach the clinic, from what you teach it." },
      { title: "Sends reminders", body: "A WhatsApp confirmation right after the call and a reminder before the visit, so fewer patients forget." },
      { title: "Never gives medical advice", body: "Questions about symptoms, reports or medicines go to your staff. It says so politely and connects the call." },
    ],
    callLanguage: "Hindi",
    call: [
      { who: "caller", text: "Namaste, Dr. Mehta kal shaam ko baithenge?", gloss: "Hello, will Dr. Mehta be in tomorrow evening?", lang: "hi-Latn" },
      { who: "agent", text: "Haan, kal shaam 5 se 8 baje tak. 5 baje aur 6:30 ka slot khaali hai.", gloss: "Yes, tomorrow 5 to 8 pm. The 5:00 and 6:30 slots are free.", lang: "hi-Latn" },
      { who: "caller", text: "5 baje theek hai. Fees kitni hai?", gloss: "5 o'clock is fine. What is the fee?", lang: "hi-Latn" },
      { who: "agent", text: "Consultation ₹600 hai. Aapka naam bata dijiye, main 5 baje book kar deti hoon.", gloss: "The consultation is ₹600. Tell me your name and I'll book 5 o'clock.", lang: "hi-Latn" },
      { who: "caller", text: "Sunita Verma." },
      { who: "agent", text: "Ho gaya, Sunita ji. Details WhatsApp par bhej rahi hoon.", gloss: "Done, Sunita ji. I'm sending the details on WhatsApp.", lang: "hi-Latn" },
    ],
    afterCall: ["Visit saved for tomorrow, 5 pm, with Dr. Mehta", "WhatsApp confirmation with the clinic's location", "Reminder set before the visit", "Summary and transcript in the console"],
    handoff: ["The caller describes symptoms or asks about medicines", "A report or test result needs explaining", "The caller asks for the doctor or a staff member by name", "Anything urgent: it rings your team at once"],
    teach: ["Doctors, their days and OPD timings", "Consultation and procedure fees", "Slot length and how many patients per slot", "Address, parking and what to bring"],
    faqs: [
      { q: "Can the AI receptionist give medical advice?", a: "No. It handles bookings, timings, fees and directions. Questions about symptoms, medicines or reports go to your staff, and it rings them with the transcript." },
      { q: "Can patients call in Hindi or a regional language?", a: "Yes. It understands 22 Indian languages and English, and speaks English and 10 Indian languages aloud, including Hindi, Tamil, Telugu, Bengali and Marathi." },
      { q: "Does it work on Sundays and at night?", a: "Yes. It answers every call, day and night, including holidays, and books into the slots you have opened." },
    ],
  },
  {
    slug: "salon-front-desk",
    role: "Salon front desk",
    heading: "AI receptionist for salons and spas",
    metaTitle: "AI Receptionist for Salons and Spas: Bookings on Call and WhatsApp | CallPlus",
    description: "An AI front desk for salons and spas: takes hair, nail and spa bookings by phone, quotes prices, and confirms on WhatsApp, in Hindi, Hinglish and more.",
    summary:
      "The salon front desk picks up while your stylists are busy with clients. It quotes service prices, checks which stylist is free, books the slot and sends the WhatsApp confirmation, in Hindi, Hinglish, English or the caller's own language. It also calls back people who ask for a call later.",
    forWhom: ["Unisex salons", "Spas and wellness centres", "Nail and lash studios", "Bridal and makeup studios"],
    jobs: [
      { title: "Takes bookings", body: "Haircuts, colour, facials, spa and nail services, with the stylist the client prefers when they have one." },
      { title: "Quotes prices", body: "Your current menu, including packages and offers, so nobody waits for a call back to hear a price." },
      { title: "Confirms on WhatsApp", body: "Booking details and directions go out before the client hangs up, and a reminder before the visit." },
      { title: "Fills gaps", body: "When a client cancels, it can offer the freed slot to the next person who calls." },
    ],
    callLanguage: "Hinglish",
    call: [
      { who: "caller", text: "Hi, kal 2 baje spa ka slot milega?", gloss: "Hi, can I get a spa slot tomorrow at 2?", lang: "hi-Latn" },
      { who: "agent", text: "Haan, kal 2 baje Anita free hain. Swedish massage ya deep tissue?", gloss: "Yes, Anita is free tomorrow at 2. Swedish massage or deep tissue?", lang: "hi-Latn" },
      { who: "caller", text: "Swedish. Kitne ka hai?", gloss: "Swedish. How much is it?", lang: "hi-Latn" },
      { who: "agent", text: "60 minutes ka ₹2,200. Book kar doon?", gloss: "₹2,200 for 60 minutes. Shall I book it?", lang: "hi-Latn" },
      { who: "caller", text: "Haan please. Neha naam hai." },
      { who: "agent", text: "Done, Neha. Kal 2 baje Anita ke saath. WhatsApp par details aa jayengi.", gloss: "Done, Neha. Tomorrow at 2 with Anita. The details will come on WhatsApp.", lang: "hi-Latn" },
    ],
    afterCall: ["Spa booked for tomorrow, 2 pm, with Anita", "WhatsApp confirmation and salon location", "Reminder before the appointment", "Caller saved to your contacts"],
    handoff: ["A complaint about an earlier service", "Bridal or group bookings that need a custom quote", "The client asks for the owner or a stylist by name", "Anything it has not been taught"],
    teach: ["Your service menu and prices", "Stylists, their skills and working days", "How long each service takes", "Cancellation and advance-payment rules"],
    faqs: [
      { q: "Can it take bookings while my staff are with clients?", a: "Yes. It answers every call itself, so nobody has to put down the scissors to pick up the phone." },
      { q: "Can it ask for an advance to hold a slot?", a: "Yes. It can send a Razorpay pay link on WhatsApp after the call, for the amount you set." },
      { q: "Will clients know they are talking to an AI?", a: "It introduces itself the way you choose, sounds natural, and callers can interrupt it like a person. When someone wants a person, it rings your team." },
    ],
  },
  {
    slug: "property-enquiry-agent",
    role: "Property enquiry agent",
    heading: "AI calling agent for real estate enquiries",
    metaTitle: "AI Calling Agent for Real Estate: Qualify Buyers, Book Site Visits | CallPlus",
    description: "An AI agent for property developers and brokers: answers enquiry calls, qualifies buyers on budget and location, and books site visits.",
    summary:
      "The property enquiry agent answers every call from your ads and listings, at any hour. It asks the buyer's budget, preferred location and configuration, answers questions about the project, and books a site visit. Your sales team gets a qualified lead with the full transcript instead of a missed call.",
    forWhom: ["Developers with live projects", "Brokers and channel partners", "Rental and resale agencies", "Plotted and villa projects"],
    jobs: [
      { title: "Answers every enquiry", body: "Calls from portals, ads and hoardings, including the ones that come in late at night and on weekends." },
      { title: "Qualifies the buyer", body: "Budget, location, configuration, timeline and whether they need a loan, asked naturally in the conversation." },
      { title: "Books site visits", body: "Fixes a day and time, sends the location on WhatsApp and reminds the buyer before the visit." },
      { title: "Calls leads back", body: "When a buyer says “call me in the evening”, it calls at that time and tries again if nobody answers." },
    ],
    callLanguage: "English",
    call: [
      { who: "caller", text: "Hi, I saw your ad for the 2 BHK flats in Wakad." },
      { who: "agent", text: "Thanks for calling. The 2 BHKs start at ₹78 lakh. Is that within your budget?" },
      { who: "caller", text: "Yes, around 80. Is possession ready?" },
      { who: "agent", text: "Tower B is ready to move in. Would you like to see a sample flat this Saturday?" },
      { who: "caller", text: "Saturday morning works." },
      { who: "agent", text: "Booked for Saturday at 11 am. I’m sending the location on WhatsApp." },
    ],
    afterCall: ["Lead saved: 2 BHK, Wakad, budget ₹80 lakh, ready to move", "Site visit on Saturday, 11 am", "Location and brochure on WhatsApp", "Sales team notified with the transcript"],
    handoff: ["The buyer wants to negotiate the price", "Questions about legal titles or approvals", "A buyer ready to book who asks for a person", "Existing customers with possession or payment issues"],
    teach: ["Projects, configurations and starting prices", "Possession dates and amenities", "Site visit days and timings", "What counts as a qualified lead for you"],
    faqs: [
      { q: "Can it call back leads from my portals?", a: "Yes. It calls people back at the time they ask for, and you can run outbound campaigns to a list of leads. Outbound calls are charged per minute from your wallet." },
      { q: "Does it share price negotiations?", a: "Only the prices you teach it. Negotiation goes to your sales team, who get the call with the transcript." },
      { q: "Can my sales team see the lead details?", a: "Yes. Every call ends with a summary and the details the buyer gave, in the console and through webhooks or the REST API to your own CRM." },
    ],
  },
  {
    slug: "admissions-counsellor",
    role: "Admissions counsellor",
    heading: "AI admissions counsellor for coaching institutes and schools",
    metaTitle: "AI Admissions Counsellor for Coaching and Schools: Calls and Demos | CallPlus",
    description: "An AI admissions counsellor that answers course and fee questions by phone, books demo classes, and follows up with parents on WhatsApp.",
    summary:
      "The admissions counsellor answers calls from students and parents during the admission rush. It explains your courses, batches and fees, books demo classes, sends the details on WhatsApp and calls back families who ask for a call later. Counsellors take over when a family is ready to enrol.",
    forWhom: ["Coaching institutes", "Schools and pre-schools", "Skill and language academies", "Colleges during admissions"],
    jobs: [
      { title: "Explains courses and fees", body: "Batches, timings, duration, fee structure and instalments, as you describe them." },
      { title: "Books demo classes", body: "Picks a demo slot that suits the student and confirms it on WhatsApp with directions." },
      { title: "Follows up", body: "Calls back families who want to think it over, at the time they ask for." },
      { title: "Speaks to parents in their language", body: "Marathi, Hindi, Tamil and more, so parents get answers without a language gap." },
    ],
    callLanguage: "Marathi",
    call: [
      { who: "caller", text: "दहावीसाठी डेमो क्लास कधी आहे?", gloss: "When is the demo class for Class 10?", lang: "mr" },
      { who: "agent", text: "शनिवारी सकाळी 10 वाजता. तुमच्यासाठी बुक करू का?", gloss: "Saturday at 10 am. Shall I book it for you?", lang: "mr" },
      { who: "caller", text: "हो. फी किती आहे?", gloss: "Yes. What is the fee?", lang: "mr" },
      { who: "agent", text: "The full year is ₹48,000, and you can pay in three instalments. I’ve booked Saturday’s demo." },
      { who: "caller", text: "Thank you." },
      { who: "agent", text: "You’ll get the address and timing on WhatsApp now." },
    ],
    afterCall: ["Demo class booked for Saturday, 10 am", "Course details and fee structure on WhatsApp", "Lead saved with class and subject", "Counsellor sees the summary before the demo"],
    handoff: ["The family wants a scholarship or a discount", "Questions about a student's specific results", "The parent is ready to enrol and pay", "Complaints from current students"],
    teach: ["Courses, batches and timings", "Fees, instalments and what is included", "Demo class schedule", "Admission steps and documents"],
    faqs: [
      { q: "Can it handle the admission-season rush?", a: "Yes. It answers calls as they come in, so families are not left on hold or sent to voicemail." },
      { q: "Can it send the fee structure on WhatsApp?", a: "Yes. It can send the details you set on WhatsApp after the call. WhatsApp messages are ₹1.50 each on pay-as-you-go." },
      { q: "Which languages can parents speak?", a: "It understands 22 Indian languages and English. It speaks Marathi, Hindi, Gujarati, Tamil, Telugu, Kannada, Malayalam, Bengali, Punjabi, Odia and English aloud." },
    ],
  },
  {
    slug: "restaurant-order-taker",
    role: "Restaurant order taker",
    heading: "AI phone agent for restaurant bookings",
    metaTitle: "AI Phone Agent for Restaurants: Table Bookings and Order Calls | CallPlus",
    description: "An AI phone agent for restaurants and cafés: takes table bookings and order calls during the rush, answers menu questions and confirms on WhatsApp.",
    summary:
      "The restaurant order taker answers the phone when your floor is full. It takes table bookings for the time and party size the guest wants, answers questions about the menu and timings, and confirms on WhatsApp. Your staff stay on the floor instead of at the phone.",
    forWhom: ["Restaurants and cafés", "Cloud kitchens with phone orders", "Banquet and party venues", "Bakeries taking custom orders"],
    jobs: [
      { title: "Takes table bookings", body: "Party size, date and time, and any request such as a birthday or a high chair." },
      { title: "Answers menu questions", body: "Veg and Jain options, today's specials, prices and timings, as you teach it." },
      { title: "Takes order details", body: "Writes down phone orders for pickup with the items and time, and creates a ticket for your kitchen team." },
      { title: "Handles the rush", body: "Answers calls that come in together at peak hours, so no guest hears an endless ring." },
    ],
    callLanguage: "Tamil",
    call: [
      { who: "caller", text: "இன்று இரவு 8 மணிக்கு 4 பேருக்கு டேபிள் கிடைக்குமா?", gloss: "Is a table for 4 available tonight at 8?", lang: "ta" },
      { who: "agent", text: "கிடைக்கும். உங்கள் பெயர் சொல்லுங்கள்.", gloss: "Yes, it is. Please tell me your name.", lang: "ta" },
      { who: "caller", text: "Ravi. Jain food irukka?", gloss: "Ravi. Do you have Jain food?", lang: "ta-Latn" },
      { who: "agent", text: "Yes, there is a Jain section on the menu. Table for 4 at 8 pm is booked, Ravi." },
      { who: "caller", text: "Super, thanks." },
      { who: "agent", text: "I’ve sent the confirmation on WhatsApp. See you tonight." },
    ],
    afterCall: ["Table for 4 tonight at 8 pm", "Note: wants Jain options", "WhatsApp confirmation with the location", "Booking shown to the floor manager"],
    handoff: ["Banquet or large-group enquiries", "A complaint about an order or a visit", "Allergy questions it has not been taught", "The guest asks for the manager"],
    teach: ["Opening hours and last order time", "Tables, capacity and booking rules", "Menu highlights, prices and dietary options", "Pickup and delivery areas"],
    faqs: [
      { q: "Can it take table bookings at peak hours?", a: "Yes. It answers calls that arrive together, so guests do not hang up while your staff are busy." },
      { q: "Can it take food orders?", a: "It can take down the order details for pickup and pass them to your team as a ticket. It does not connect to POS systems unless you build that with webhooks or the REST API." },
      { q: "Does it speak Tamil?", a: "Yes. It speaks Tamil aloud, along with English and nine other Indian languages, and understands 22 Indian languages." },
    ],
  },
  {
    slug: "d2c-support-desk",
    role: "D2C support desk",
    heading: "AI customer support agent for D2C brands",
    metaTitle: "AI Customer Support Agent for D2C Brands: Calls, WhatsApp, Tickets | CallPlus",
    description: "An AI support agent for D2C and online stores: answers order status, returns and store-hour calls, and opens a ticket when a person must step in.",
    summary:
      "The D2C support desk answers the calls and WhatsApp messages that pile up on your support line. It answers questions about orders, returns, sizes and store hours from what you teach it, and when a case needs a person, it opens a ticket with the transcript so your team picks it up without asking again.",
    forWhom: ["D2C brands", "Online stores with phone support", "Retail chains", "Marketplace sellers"],
    jobs: [
      { title: "Answers common questions", body: "Delivery times, return and exchange rules, sizes, store hours and cash-on-delivery, from your policies." },
      { title: "Looks up orders", body: "With webhooks or the REST API, it can read order status from your own system and tell the caller." },
      { title: "Opens tickets", body: "When a refund, damage or missing item needs a person, it creates a ticket with the details and transcript." },
      { title: "Covers WhatsApp too", body: "The same agent replies on WhatsApp, so calls and chats land in one inbox." },
    ],
    callLanguage: "English",
    call: [
      { who: "caller", text: "Hi, my order hasn't arrived. It's been five days." },
      { who: "agent", text: "Sorry about that. Can you tell me your order number?" },
      { who: "caller", text: "It's 48213." },
      { who: "agent", text: "Thanks. It left our warehouse yesterday and should reach you by tomorrow evening." },
      { who: "caller", text: "Okay. Can I still exchange the size?" },
      { who: "agent", text: "Yes, within 7 days of delivery. I’ll send the exchange steps on WhatsApp." },
    ],
    afterCall: ["Order status shared with the caller", "Exchange steps sent on WhatsApp", "Call logged against the customer", "Ticket opened if the order is still missing"],
    handoff: ["Refunds or damaged items", "An angry customer who asks for a person", "Payment problems", "Anything outside your written policies"],
    teach: ["Shipping times and partners", "Return, exchange and refund rules", "Size guides and product care", "Store addresses and hours"],
    faqs: [
      { q: "Can it check the status of an order?", a: "Yes, if you connect your order system through webhooks or the REST API. Without that, it answers from your policies and opens a ticket for anything order-specific." },
      { q: "What happens when it cannot solve a case?", a: "It opens a ticket and can ring your team. The first person to answer gets the full transcript, so the customer never repeats themselves." },
      { q: "Does it answer WhatsApp messages too?", a: "Yes. Phone calls, WhatsApp, SMS, email, web chat and web forms come into one inbox." },
    ],
  },
  {
    slug: "diagnostics-lab-desk",
    role: "Diagnostics lab desk",
    heading: "AI receptionist for diagnostic labs",
    metaTitle: "AI Receptionist for Diagnostic Labs: Test Prices and Home Pickups | CallPlus",
    description: "An AI receptionist for pathology and diagnostic labs: quotes test prices, books home sample pickups, and sends reminders on WhatsApp.",
    summary:
      "The diagnostics lab desk answers calls about tests and prices, books home sample collections and walk-in slots, and reminds patients about fasting the night before. Questions about reports go to your staff with the transcript.",
    forWhom: ["Pathology labs", "Diagnostic centres", "Collection centres", "Health-checkup providers"],
    jobs: [
      { title: "Quotes test prices", body: "Individual tests and health packages, with what each includes, from your price list." },
      { title: "Books home pickups", body: "Takes the address and a time window for the phlebotomist, and confirms on WhatsApp." },
      { title: "Sends preparation reminders", body: "Fasting and other instructions go out the evening before the test." },
      { title: "Routes report questions", body: "Anything about results goes to your staff, never answered by the AI." },
    ],
    callLanguage: "Bengali",
    call: [
      { who: "caller", text: "কাল সকালে বাড়ি থেকে রক্তের নমুনা নিতে পারবেন?", gloss: "Can you collect a blood sample from home tomorrow morning?", lang: "bn" },
      { who: "agent", text: "হ্যাঁ, সকাল ৭টায়। ঠিকানাটা বলবেন?", gloss: "Yes, at 7 am. Could you tell me the address?", lang: "bn" },
      { who: "caller", text: "Salt Lake, Sector 2. Thyroid test er dam koto?", gloss: "Salt Lake, Sector 2. How much is the thyroid test?", lang: "bn-Latn" },
      { who: "agent", text: "The thyroid profile is ₹550, and home collection is free above ₹500." },
      { who: "caller", text: "Okay, book it." },
      { who: "agent", text: "Booked for 7 am tomorrow. Please don’t eat after 10 pm tonight. I’ll send this on WhatsApp." },
    ],
    afterCall: ["Home pickup booked for 7 am", "Fasting instructions on WhatsApp", "Address saved for the phlebotomist", "Summary in the console"],
    handoff: ["Questions about a report or result", "A doctor calling about a patient", "Corporate or bulk health-checkup enquiries", "Complaints about a collection"],
    teach: ["Tests, packages and prices", "Home collection areas and timings", "Preparation instructions for each test", "When reports are ready"],
    faqs: [
      { q: "Will the AI explain test results?", a: "No. Questions about reports go to your staff, who get the call with the transcript." },
      { q: "Can it book home sample collection?", a: "Yes. It takes the address and a time slot you have opened, and confirms on WhatsApp." },
      { q: "Can patients call in Bengali?", a: "Yes. It speaks Bengali aloud, and understands 22 Indian languages and English." },
    ],
  },
  {
    slug: "payment-reminder-caller",
    role: "Payment reminder caller",
    heading: "AI payment reminder calls",
    metaTitle: "AI Payment Reminder Calls with a Razorpay Pay Link | CallPlus",
    description: "Polite AI payment reminder calls for fees, invoices and EMIs, with a Razorpay pay link on WhatsApp. You choose who it calls and when.",
    summary:
      "The payment reminder caller rings the customers you choose about dues you have listed: fees, invoices or instalments. It reminds them politely, answers simple questions about the amount and due date, and sends a Razorpay pay link on WhatsApp so they can pay right away. Disputes go to your accounts team.",
    forWhom: ["Schools and coaching fee collection", "Clinics and labs with pending bills", "Subscription and service businesses", "Distributors with invoices due"],
    jobs: [
      { title: "Calls from your list", body: "You upload who owes what and when to call. It runs as an outbound campaign you can pause at any time." },
      { title: "Reminds politely", body: "States the amount and due date, and listens if the customer has a question." },
      { title: "Sends a pay link", body: "A Razorpay pay link on WhatsApp, so paying takes a minute." },
      { title: "Notes promises to pay", body: "When someone says “I’ll pay on Friday”, it records the date and can call again then." },
    ],
    callLanguage: "Hindi",
    call: [
      { who: "agent", text: "Namaste, main Sunrise Academy se bol rahi hoon. Aapki November ki fees ₹4,500 baaki hai.", gloss: "Hello, I'm calling from Sunrise Academy. Your November fee of ₹4,500 is due.", lang: "hi-Latn" },
      { who: "caller", text: "Haan, bhool gaya tha. Online kaise bharun?", gloss: "Yes, I forgot. How do I pay online?", lang: "hi-Latn" },
      { who: "agent", text: "Main abhi WhatsApp par pay link bhej rahi hoon.", gloss: "I'm sending a pay link on WhatsApp right now.", lang: "hi-Latn" },
      { who: "caller", text: "Theek hai, aaj shaam bhar dunga.", gloss: "Okay, I'll pay this evening.", lang: "hi-Latn" },
      { who: "agent", text: "Dhanyavaad. Link bhej diya hai.", gloss: "Thank you. The link has been sent.", lang: "hi-Latn" },
    ],
    afterCall: ["Razorpay pay link sent on WhatsApp", "Promise to pay: this evening", "Payment shows in the console when it is made", "No repeat call once paid"],
    handoff: ["The customer disputes the amount", "Requests for more time or a discount", "Any sign of distress or hardship", "The customer asks not to be called"],
    teach: ["Who owes what, and the due dates", "What it may say about late fees", "When to call and how often", "Who in your team handles disputes"],
    faqs: [
      { q: "Who does it call?", a: "Only the people you list in a campaign, at the times you set. You can pause a campaign with one click." },
      { q: "How do customers pay?", a: "It sends a Razorpay pay link on WhatsApp. Payments made through the link show up in the console." },
      { q: "What does an outbound call cost?", a: "Outbound calls are ₹8 to ₹9 a minute from your wallet, depending on how much you top up. WhatsApp messages are ₹1.50 each. Prices exclude 18% GST." },
    ],
  },
  {
    slug: "service-booking-agent",
    role: "Service booking agent",
    heading: "AI booking agent for home services and repairs",
    metaTitle: "AI Booking Agent for AC, Appliance and Home Repair Services | CallPlus",
    description: "An AI booking agent for AC, appliance and home repair businesses: takes service requests by phone, books technician visits and confirms on WhatsApp.",
    summary:
      "The service booking agent takes calls for AC servicing, appliance repairs and home services. It asks what is wrong, books a technician visit in your area and time slots, confirms on WhatsApp and lets the customer know the visiting charge. Your dispatcher sees every booking with the details.",
    forWhom: ["AC and appliance service centres", "Plumbing and electrical services", "Pest control companies", "Water purifier and RO service"],
    jobs: [
      { title: "Takes the service request", body: "Which appliance, what is wrong, the brand and the address, asked in a natural order." },
      { title: "Books a technician", body: "Offers the time slots you have open for that area and saves the visit." },
      { title: "Shares charges up front", body: "Visiting charges and common service prices, so there are no surprises at the door." },
      { title: "Reminds and reschedules", body: "A reminder before the visit, and easy rescheduling if the customer will not be home." },
    ],
    callLanguage: "Telugu",
    call: [
      { who: "caller", text: "AC సర్వీస్ కోసం టెక్నీషియన్ రేపు రాగలరా?", gloss: "Can a technician come tomorrow for AC service?", lang: "te" },
      { who: "agent", text: "అవును, ఉదయం 11 గంటలకు. మీ చిరునామా చెప్పండి.", gloss: "Yes, at 11 am. Please tell me your address.", lang: "te" },
      { who: "caller", text: "Kukatpally, KPHB Colony. Cooling sarigaa ledu.", gloss: "Kukatpally, KPHB Colony. It isn't cooling properly.", lang: "te-Latn" },
      { who: "agent", text: "Noted: split AC not cooling. The visiting charge is ₹299, adjusted in the bill if you go ahead with the repair." },
      { who: "caller", text: "Okay, book it." },
      { who: "agent", text: "Booked for 11 am tomorrow. The technician’s details will come on WhatsApp." },
    ],
    afterCall: ["Technician visit tomorrow, 11 am, KPHB Colony", "Issue noted: split AC not cooling", "WhatsApp confirmation and charges", "Dispatcher notified"],
    handoff: ["Warranty or billing disputes", "Complaints about an earlier visit", "Commercial or bulk service contracts", "An emergency the caller describes"],
    teach: ["Services, brands and areas you cover", "Time slots per area", "Visiting charges and common prices", "Warranty and repeat-visit rules"],
    faqs: [
      { q: "Can it book visits only in areas we serve?", a: "Yes. You tell it which areas you cover and the slots for each, and it only offers those." },
      { q: "Can it tell the customer the charges?", a: "Yes, the charges you teach it, such as the visiting fee and common repair prices." },
      { q: "Can my dispatcher get the bookings automatically?", a: "Bookings appear in the console, and you can send them to your own system with webhooks or the REST API." },
    ],
  },
  {
    slug: "hotel-reservations",
    role: "Hotel reservations",
    heading: "AI reservations agent for hotels and homestays",
    metaTitle: "AI Reservations Agent for Hotels and Homestays: Calls Answered 24x7 | CallPlus",
    description: "An AI reservations agent for hotels, resorts and homestays: answers room and rate questions by phone, takes reservation requests and helps guests check in.",
    summary:
      "The hotel reservations agent answers calls from guests at any hour. It tells them about room types, rates and what is included, takes reservation requests for the dates they want, and answers check-in, parking and directions questions. Your front office confirms the booking with the details already written down.",
    forWhom: ["Independent hotels", "Resorts", "Homestays and guest houses", "Service apartments"],
    jobs: [
      { title: "Answers room and rate questions", body: "Room types, what is included, check-in times and policies, from what you teach it." },
      { title: "Takes reservation requests", body: "Dates, guests, room type and special requests, saved for your front office to confirm." },
      { title: "Helps guests on the way", body: "Directions, parking, early check-in and airport transfer questions, any time of night." },
      { title: "Speaks to guests from anywhere", body: "English and Indian languages, so guests from across the country are at ease." },
    ],
    callLanguage: "English",
    call: [
      { who: "caller", text: "Hi, do you have a deluxe room for two nights from the 20th?" },
      { who: "agent", text: "Let me note that: deluxe room, two nights from 20 December. How many guests?" },
      { who: "caller", text: "Two adults. Is breakfast included?" },
      { who: "agent", text: "Yes, breakfast is included in the deluxe rate of ₹5,800 a night." },
      { who: "caller", text: "Great, please hold it." },
      { who: "agent", text: "I’ve sent your request to our front office. They’ll confirm on WhatsApp shortly." },
    ],
    afterCall: ["Reservation request: deluxe, 20 to 22 December, 2 adults", "Rate and inclusions shared", "Front office notified to confirm", "Guest details saved"],
    handoff: ["Group and wedding bookings", "Rate negotiations or corporate rates", "Complaints during a stay", "Anything about payments or refunds"],
    teach: ["Room types, rates and inclusions", "Check-in, check-out and cancellation policies", "Directions, parking and transfers", "Who confirms reservations, and how"],
    faqs: [
      { q: "Can it confirm bookings on its own?", a: "It takes the reservation request with every detail and your front office confirms it, unless you connect your booking system through webhooks or the REST API." },
      { q: "Does it answer calls at night?", a: "Yes. It answers every call, day and night, so late-night guests and international callers get through." },
      { q: "Can guests interrupt it with questions?", a: "Yes. It stops, listens and answers, like a person would." },
    ],
  },
]

export const getAgentPage = (slug: string) => AI_AGENT_PAGES.find((a) => a.slug === slug)
export const agentSlugForRole = (role: string) => AI_AGENT_PAGES.find((a) => a.role === role)?.slug
