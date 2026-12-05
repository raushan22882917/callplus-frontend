/**
 * Public answers for search and for AI answer engines.
 * Every figure comes from the plan catalogue, the rate card, or the language list.
 * Nothing here claims a rank, a certificate, or a phone number we cannot provide.
 */

import { TIERS } from "@/lib/plans"
import { MESSAGE_RATES, MINUTE_TIERS, OWN_LINE_RATE } from "@/lib/rates"
import { SARVAM_HEARD_LANGUAGES, SARVAM_SPOKEN_LANGUAGES, languageLabel } from "@/lib/sarvam"
import { SITE_URL } from "@/lib/seo"

export const ANSWERS_UPDATED = "2026-12-05"

export interface AnswerTable {
  caption: string
  headers: string[]
  rows: string[][]
}

export interface AnswerSection {
  heading: string
  paragraphs: string[]
  table?: AnswerTable
  steps?: string[]
}

export interface Answer {
  slug: string
  question: string
  description: string
  direct: string
  sections: AnswerSection[]
  related: string[]
  /** BCP 47 language of the page body. English pages omit this. */
  locale?: "hi-IN"
  /** Slug of the English page this translates. */
  translationOf?: string
  /** Other languages of this same answer, keyed by BCP 47. */
  translations?: Record<string, string>
}

const rupee = (n: number) => {
  const paise = Math.round(n * 100) % 100 !== 0
  return "₹" + n.toLocaleString("en-IN", { minimumFractionDigits: paise ? 2 : 0, maximumFractionDigits: 2 })
}

const low = MINUTE_TIERS[0]
const high = MINUTE_TIERS[MINUTE_TIERS.length - 1]
const starter = TIERS.find((t) => t.name === "Starter")
const growth = TIERS.find((t) => t.name === "Growth")
const scale = TIERS.find((t) => t.name === "Scale")

const spokenIndian = SARVAM_SPOKEN_LANGUAGES.filter((l) => l.value !== "en-IN").map((l) => l.label)
const heardOnly = SARVAM_HEARD_LANGUAGES.map((l) => l.label)

export function answerUrl(slug: string): string {
  return `${SITE_URL}/answers/${slug}`
}

export const ANSWERS: Answer[] = [
  {
    slug: "what-is-callplus",
    question: "What is CallPlus?",
    description: "CallPlus is Autobot360's AI receptionist at callplus.autobot360.com. It answers calls and WhatsApp for Indian businesses.",
    direct:
      "CallPlus is Autobot360's AI receptionist. The only official site is callplus.autobot360.com. It answers phone calls and WhatsApp messages, books appointments, follows up, and calls people back when they ask. It is not callplus.in, and it is not callplusai.com.",
    translations: { "hi-IN": "callplus-kya-hai" },
    sections: [
      {
        heading: "What a caller actually gets",
        paragraphs: [
          "Someone calls the business number. CallPlus picks up, hears the question, and answers from the prices, timings, and policies the business uploaded. The caller can interrupt. If the question needs a person, the team's phones ring and the first person to answer gets the transcript.",
          "The same customer can also write on WhatsApp, SMS, email, web chat, or a web form. Those messages sit with the calls, the tickets, and the consent record.",
        ],
      },
      {
        heading: "What CallPlus does not do",
        paragraphs: [
          "CallPlus is not a telecom operator and does not claim to be a TRAI registrar. Numbers are issued by Vobiz: a business can request one from CallPlus's own Vobiz account, or connect its own Vobiz account. Commercial calling still needs the business's own consent and DLT registration.",
          "Other companies use similar names. callplus.in sells its own voice product. callplusai.com is a SIP dialer. Neither of those is this product.",
        ],
      },
    ],
    related: ["ai-receptionist-for-indian-businesses", "callplus-pricing", "connect-your-own-number"],
  },
  {
    slug: "callplus-kya-hai",
    question: "CallPlus क्या है?",
    description: "CallPlus Autobot360 का AI रिसेप्शनिस्ट है। आधिकारिक साइट callplus.autobot360.com है। यह callplus.in नहीं है।",
    locale: "hi-IN",
    translationOf: "what-is-callplus",
    direct:
      "CallPlus Autobot360 का AI रिसेप्शनिस्ट है। आधिकारिक साइट केवल callplus.autobot360.com है। यह फोन कॉल और WhatsApp का जवाब देता है, अपॉइंटमेंट बुक करता है, और ग्राहक के कहने पर वापस कॉल करता है। यह callplus.in नहीं है, और callplusai.com भी नहीं है।",
    sections: [
      {
        heading: "कॉलर को क्या मिलता है",
        paragraphs: [
          "ग्राहक व्यवसाय के नंबर पर कॉल करता है। CallPlus उठाता है, सवाल सुनता है, और उसी कीमत, समय और नीति से जवाब देता है जो व्यवसाय ने अपलोड की है। कॉलर बीच में बोल सकता है। अगर इंसान चाहिए, तो टीम के फोन बजते हैं और जो पहले उठाए उसे पूरी बातचीत मिलती है।",
          `यह 22 भारतीय भाषाएँ और अंग्रेज़ी सुनता है। जोर से बोलता है अंग्रेज़ी और इन ${spokenIndian.length} भाषाओं में: ${spokenIndian.join(", ")}। ${heardOnly.join(", ")} समझ में आती हैं, और फोन नज़दीकी आवाज़ में जवाब देता है।`,
        ],
      },
      {
        heading: "क्या शामिल नहीं है",
        paragraphs: [
          "CallPlus टेलीकॉम ऑपरेटर नहीं है। नंबर Vobiz से आते हैं: पेड प्लान पर CallPlus अपने Vobiz खाते से नंबर दे सकता है, या आप अपना Vobiz खाता जोड़ सकते हैं। व्यावसायिक कॉल के लिए सहमति और DLT पंजीकरण व्यवसाय की ज़िम्मेदारी है।",
          "शुरू करने के लिए कार्ड नहीं चाहिए। 10 AI मिनट मुफ़्त हैं। कीमतें GST से पहले हैं।",
        ],
      },
    ],
    related: ["what-is-callplus", "hindi-ai-voice-agent", "callplus-pricing"],
  },
  {
    slug: "ai-receptionist-for-indian-businesses",
    question: "What is an AI receptionist for an Indian business?",
    description: "An AI receptionist answers the business line and WhatsApp when the team cannot, in Indian languages, then hands the hard calls to a person.",
    direct:
      "An AI receptionist answers the business phone and WhatsApp when nobody is free to pick up. On CallPlus it hears 22 Indian languages and English, answers from the business's own notes, books a time, and rings a person when the question is too hard.",
    sections: [
      {
        heading: "Who it is for",
        paragraphs: [
          "A clinic, a coaching desk, a shop, or a small sales team loses the call that comes while everyone is busy. The receptionist covers that gap. It is not a replacement for the person who has to make a judgement. It is the one that picks up, writes down what was asked, and brings a person in with the transcript.",
        ],
      },
      {
        heading: "What you need before the first real call",
        paragraphs: [
          "A phone number, a short page of prices and timings, and someone on the team whose phone can ring for a handover. On a paid plan CallPlus can assign you a number from its own Vobiz account, or you can use a number on your own Vobiz account.",
        ],
      },
    ],
    related: ["what-is-callplus", "set-up-callplus", "human-handoff"],
  },
  {
    slug: "hindi-ai-voice-agent",
    question: "Does CallPlus speak Hindi and other Indian languages?",
    description: "CallPlus hears 22 Indian languages and English. It speaks English and 10 Indian languages aloud. The other 12 are understood and answered with the nearest voice.",
    direct:
      `Yes. CallPlus hears 22 Indian languages and English. It speaks aloud in English and ${spokenIndian.length} Indian languages: ${spokenIndian.join(", ")}. It understands ${heardOnly.join(", ")} as well, and answers those in the nearest voice.`,
    sections: [
      {
        heading: "Heard, spoken, and the nearest voice",
        paragraphs: [
          "Hearing and speaking are not the same list. A caller can talk in any of the 23. The agent speaks the 11 that have their own voice. For the other 12, the phone still understands the caller and answers with the Hindi or Bengali voice, written in that voice's script.",
        ],
        table: {
          caption: "Languages CallPlus hears, and which voice speaks back.",
          headers: ["Language", "Heard", "Spoken aloud", "Voice used"],
          rows: [
            ...SARVAM_SPOKEN_LANGUAGES.map((l) => [l.label, "Yes", "Yes", l.label]),
            ...SARVAM_HEARD_LANGUAGES.map((l) => [l.label, "Yes", "No", languageLabel(l.voiceAs)]),
          ],
        },
      },
      {
        heading: "One call, one language setting",
        paragraphs: [
          "Each agent has one language. Callers of that language are heard in it. Agents use Indian languages only, spoken with Sarvam voices.",
        ],
      },
    ],
    related: ["your-own-sarvam-key", "what-is-callplus", "callplus-kya-hai"],
  },
  {
    slug: "whatsapp-and-calls-together",
    question: "Can one customer have calls and WhatsApp in one place?",
    description: "CallPlus keeps a customer's calls, WhatsApp and other messages, tickets, and consent on one customer page.",
    direct:
      "Yes. Open the customer and you see their calls, WhatsApp and other messages, tickets, and consent together. The channels are phone, WhatsApp, SMS, email, web chat, and web forms.",
    sections: [
      {
        heading: "What is on the customer page",
        paragraphs: [
          "A call that became a WhatsApp message the next morning is the same person, not two inboxes you have to reconcile by hand. The page shows the recent calls, the messages that are not internal notes, the tickets, and whether the person gave consent.",
        ],
      },
      {
        heading: "WhatsApp is your own Meta account",
        paragraphs: [
          "The workspace connects its own WhatsApp Cloud API token. CallPlus does not give you a WhatsApp number. Message price on the pay-as-you-go card is separate from the call minute.",
        ],
      },
    ],
    related: ["callplus-pricing", "missed-calls-and-callbacks", "what-is-callplus"],
  },
  {
    slug: "callplus-pricing",
    question: "How much does CallPlus cost?",
    description: `AI calls from ${rupee(high.inbound)} a minute, pay as you go with no monthly fee. Top up from ${rupee(low.from)}. 10 free minutes, no card. Prices exclude GST.`,
    direct:
      `Pay for what you use from a prepaid wallet, with no monthly fee, or take a monthly plan. Answered calls are ${rupee(low.inbound)} a minute on the smallest top-up (${rupee(low.from)}) and fall to ${rupee(high.inbound)} on a top-up of ${rupee(high.from)} or more. Outbound calls are ${rupee(low.outbound)} falling to ${rupee(high.outbound)}. Browser calls and calls on a number from your own Vobiz account are ${rupee(OWN_LINE_RATE)} a minute. WhatsApp is ${rupee(MESSAGE_RATES.whatsapp)} a message and email ${rupee(MESSAGE_RATES.email)}. Monthly plans are Free, Starter ${starter ? rupee(starter.monthly) : ""}, Growth ${growth ? rupee(growth.monthly) : ""}, and Scale ${scale ? rupee(scale.monthly) : ""}. Prices exclude GST of 18%. The free plan includes 10 AI minutes and does not need a card.`,
    sections: [
      {
        heading: "Pay for what you use",
        paragraphs: [
          "The minute rate is set by the size of each top-up and stays until the next one. A bigger top-up pays less per minute. Message prices do not change with the tier. The balance never expires.",
        ],
        table: {
          caption: "Call minute rates before GST. The tier is the top-up that earns it.",
          headers: ["Top-up from", "Answered call, per minute", "Outbound call, per minute"],
          rows: MINUTE_TIERS.map((t) => [rupee(t.from), rupee(t.inbound), rupee(t.outbound)]),
        },
      },
      {
        heading: "Monthly plans",
        paragraphs: [
          "A plan is a fixed bill with a bundle of minutes, messages, agents, and numbers. Annual billing is ten months for twelve. Going past the bundle can be billed as extra usage. That extra is an invoice you choose to pay. CallPlus does not charge the card by itself.",
        ],
        table: {
          caption: "Monthly price before GST, and what the plan includes.",
          headers: ["Plan", "Monthly price", "Included"],
          rows: TIERS.map((t) => [t.name, t.monthly === 0 ? "₹0" : rupee(t.monthly), t.features.join("; ")]),
        },
      },
    ],
    related: ["ai-call-cost-per-minute-india", "your-own-sarvam-key", "set-up-callplus"],
  },
  {
    slug: "ai-call-cost-per-minute-india",
    question: "How much does an AI phone call cost per minute in India?",
    description: `With CallPlus, an AI call costs ${rupee(high.inbound)} to ${rupee(low.inbound)} a minute answered and ${rupee(high.outbound)} to ${rupee(low.outbound)} outbound, pay as you go. No monthly fee.`,
    direct:
      `On CallPlus an AI phone call costs ${rupee(high.inbound)} to ${rupee(low.inbound)} a minute when a customer calls you, and ${rupee(high.outbound)} to ${rupee(low.outbound)} a minute when the AI calls an Indian mobile, before GST of 18%. You pay from a prepaid wallet with no monthly fee. The smallest top-up is ${rupee(low.from)}, and a top-up of ${rupee(high.from)} or more gets the lowest rate. The minute includes the phone line, Hindi and English speech, and the AI. Each call is rounded up to whole minutes, and an unanswered call costs nothing.`,
    sections: [
      {
        heading: "Rate by top-up",
        paragraphs: [
          "The rate is set by the size of each top-up and stays until the next one. The wallet balance never expires.",
        ],
        table: {
          caption: "AI call minute rates before GST.",
          headers: ["Top-up from", "Customer calls you, per minute", "AI calls a mobile, per minute"],
          rows: MINUTE_TIERS.map((t) => [rupee(t.from), rupee(t.inbound), rupee(t.outbound)]),
        },
      },
      {
        heading: "What a minute includes",
        paragraphs: [
          "The Indian phone line, the AI hearing the caller in 22 Indian languages and English, the AI's reply, and its voice. There are no speech or AI keys to bring and no per-seat fee.",
          `Messages are priced separately: WhatsApp ${rupee(MESSAGE_RATES.whatsapp)} a message and email ${rupee(MESSAGE_RATES.email)}. A browser call, or a call on a number from your own Vobiz account, is ${rupee(OWN_LINE_RATE)} a minute.`,
        ],
      },
      {
        heading: "Example",
        paragraphs: [
          `A clinic that answers 300 minutes of calls a month on a ${rupee(MINUTE_TIERS[1].from)} top-up pays 300 × ${rupee(MINUTE_TIERS[1].inbound)} = ${rupee(300 * MINUTE_TIERS[1].inbound)}, plus GST. With 10 free minutes at sign-up, the first calls cost nothing.`,
        ],
      },
    ],
    related: ["callplus-pricing", "ai-receptionist-for-indian-businesses", "set-up-callplus"],
    translations: { "hi-IN": "ai-call-ka-rate" },
  },
  {
    slug: "ai-call-ka-rate",
    question: "AI कॉल का रेट प्रति मिनट कितना है?",
    description: `CallPlus पर AI कॉल ${rupee(high.inbound)} प्रति मिनट से। कोई मासिक शुल्क नहीं, ${rupee(low.from)} से रिचार्ज।`,
    direct:
      `CallPlus पर जब ग्राहक आपको कॉल करता है तो AI कॉल ${rupee(high.inbound)} से ${rupee(low.inbound)} प्रति मिनट है, और जब AI किसी भारतीय मोबाइल पर कॉल करता है तो ${rupee(high.outbound)} से ${rupee(low.outbound)} प्रति मिनट, 18% GST अलग। प्रीपेड वॉलेट से भुगतान, कोई मासिक शुल्क नहीं। सबसे छोटा रिचार्ज ${rupee(low.from)} है, और ${rupee(high.from)} या उससे ज़्यादा के रिचार्ज पर सबसे कम रेट मिलता है। हर कॉल पूरे मिनट में गिनी जाती है, और बिना जवाब की कॉल मुफ़्त है।`,
    sections: [
      {
        heading: "रिचार्ज के हिसाब से रेट",
        paragraphs: ["रेट हर रिचार्ज के आकार से तय होता है और अगले रिचार्ज तक रहता है। वॉलेट बैलेंस कभी खत्म नहीं होता।"],
        table: {
          caption: "AI कॉल प्रति मिनट रेट, GST से पहले।",
          headers: ["रिचार्ज", "ग्राहक आपको कॉल करे", "AI मोबाइल पर कॉल करे"],
          rows: MINUTE_TIERS.map((t) => [rupee(t.from), rupee(t.inbound), rupee(t.outbound)]),
        },
      },
    ],
    related: ["callplus-kya-hai", "ai-call-cost-per-minute-india"],
    locale: "hi-IN",
    translationOf: "ai-call-cost-per-minute-india",
  },
  {
    slug: "your-own-sarvam-key",
    question: "Can we use our own Sarvam key, or CallPlus voice?",
    description: "CallPlus voice only. Every call hears and speaks with CallPlus's Sarvam account, and a plan or wallet minute is used.",
    direct:
      "Every call uses CallPlus's own Sarvam account to hear and speak, so there is no key to bring. The call uses one plan minute or one wallet minute per call minute.",
    sections: [
      {
        heading: "The price",
        paragraphs: [
          "Sarvam is included. You do not have to set anything up, and own keys for Sarvam or other speech providers are not offered.",
        ],
      },
    ],
    related: ["callplus-pricing", "hindi-ai-voice-agent", "connect-your-own-number"],
  },
  {
    slug: "connect-your-own-number",
    question: "How do we connect an Indian phone number?",
    description: "Request a number from CallPlus, or connect a number already on your own Vobiz account.",
    direct:
      "Two ways. On a paid plan, press Request a number on the Phone numbers page and CallPlus assigns you a number from its own Vobiz account. Or connect your own Vobiz account and add a number that is already on it. Buying a number of your own happens in Vobiz, not inside CallPlus.",
    sections: [
      {
        heading: "A number from CallPlus",
        paragraphs: [
          "Send a request with an optional note, such as a city or what the number is for. A CallPlus admin assigns a free number, and it shows on your Phone numbers page as provided by CallPlus. You can give it back at any time.",
        ],
      },
      {
        heading: "Your own Vobiz number",
        paragraphs: [
          "Add your Vobiz Auth ID and Auth Token for the workspace, from API Settings in the Vobiz console. CallPlus then lists the numbers on that account. Choose one, paste the Answer URL CallPlus gives you into your Vobiz application, and calls to it are answered here. The number stays on your Vobiz account.",
        ],
      },
    ],
    related: ["set-up-callplus", "what-is-callplus", "your-own-sarvam-key"],
  },
  {
    slug: "missed-calls-and-callbacks",
    question: "Can CallPlus call someone back later?",
    description: "If a caller asks for a callback, CallPlus calls at that time and tries again if nobody answers.",
    direct:
      "Yes. If someone says to call them in a few minutes, or at a time they name, CallPlus places that call then. If nobody answers, it tries again. The same customer keeps the earlier call and the later one together.",
    sections: [
      {
        heading: "What the caller can ask for",
        paragraphs: [
          "A short delay, such as five minutes, or a later time. The callback is an outbound call, so it uses the outbound minute rate unless the workspace is on its own AI key for the whole call.",
        ],
      },
    ],
    related: ["whatsapp-and-calls-together", "callplus-pricing", "human-handoff"],
  },
  {
    slug: "human-handoff",
    question: "What happens when the AI cannot answer?",
    description: "The team's phones ring. The first person to pick up gets the transcript of what was already said.",
    direct:
      "Your team's phones ring. The first person to answer gets the transcript, so the caller does not have to start again. You can also pause an agent or a campaign with one click.",
    sections: [
      {
        heading: "What the person receives",
        paragraphs: [
          "The handover is the conversation so far, not a blank line. Tickets can be opened from the same call. Recording of the audio stays off until the workspace turns it on.",
        ],
      },
    ],
    related: ["call-recording-and-privacy", "ai-receptionist-vs-a-phone-menu", "what-is-callplus"],
  },
  {
    slug: "ai-receptionist-vs-a-phone-menu",
    question: "How is CallPlus different from a phone menu?",
    description: "A phone menu asks the caller to press a number. CallPlus hears the question in Indian languages and can hand the call to a person with the transcript.",
    direct:
      "A phone menu asks the caller to press 1 or 2. CallPlus hears a spoken question in 22 Indian languages and English, answers from your notes, and rings a person with the transcript when it should not continue alone.",
    sections: [
      {
        heading: "The practical differences",
        paragraphs: [
          "This is a description of CallPlus next to a typical keypad menu. It is not a ranking of other companies.",
        ],
        table: {
          caption: "A keypad menu compared with what CallPlus does.",
          headers: ["", "A keypad menu", "CallPlus"],
          rows: [
            ["Caller", "Presses a digit", "Speaks, and can interrupt"],
            ["Languages", "One recorded prompt", "22 Indian languages and English, heard"],
            ["After you upload prices and timings", "The recording does not read them", "Answers from those notes"],
            ["Hard question", "A queue, if one is built", "Your phones ring with the transcript"],
            ["WhatsApp", "A different tool", "Same customer page as the call"],
            ["Number", "From your telecom", "A Vobiz number, from CallPlus or your own account"],
          ],
        },
      },
    ],
    related: ["hindi-ai-voice-agent", "human-handoff", "whatsapp-and-calls-together"],
  },
  {
    slug: "set-up-callplus",
    question: "How do we set up CallPlus?",
    description: "Create an account, connect a number you already have, teach the agent your prices and timings, then turn it on. The free start is 10 AI minutes and no card.",
    direct:
      "Create the account, get a number (request one from CallPlus, or connect your own Vobiz account), write what the agent may say, and upload your prices and timings. Then place a test call. The free start is 10 AI minutes and does not ask for a card.",
    sections: [
      {
        heading: "The order that works",
        paragraphs: ["Nothing is dialled to a real customer until you point a number at an agent and turn it on."],
        steps: [
          "Create the workspace. The free plan starts with 10 AI minutes and no card.",
          "Get a number: request one from CallPlus on a paid plan, or connect your own Vobiz account and add a number on it.",
          "Create an agent. Pick the language and the voice.",
          "Upload the prices, timings, and policies it is allowed to use.",
          "Call the number yourself. Then turn it on for customers.",
        ],
      },
    ],
    related: ["connect-your-own-number", "callplus-pricing", "what-is-callplus"],
  },
  {
    slug: "call-recording-and-privacy",
    question: "Is a CallPlus workspace private, and are calls recorded?",
    description: "Each workspace is isolated. Call audio is not recorded until that workspace turns recording on.",
    direct:
      "Each workspace's data is kept apart from the others. Call recording is off until someone in that workspace turns it on. A person who wants their data asks the business that called them. That business uses its own privacy link.",
    sections: [
      {
        heading: "What is stored",
        paragraphs: [
          "The call record, the transcript, messages, tickets, and consent belong to the workspace that handled the customer. Another workspace cannot read them through the app.",
          "Turning recording on is a choice. Leaving it off means the audio file is not kept. The transcript of what was said can still exist, because that is how the handover and the customer page work.",
        ],
      },
    ],
    related: ["human-handoff", "what-is-callplus", "whatsapp-and-calls-together"],
  },
  {
    slug: "clone-a-voice",
    question: "Can the AI agent speak in our own voice?",
    description: "Yes. Record a short sample with consent and the agent can speak in that voice, using Sarvam voice cloning.",
    direct:
      "Yes. A workspace member records a short reading in the dashboard, confirms that the speaker consents, and the agent can then speak in that voice. Cloning uses Sarvam, and each clone belongs to one workspace.",
    sections: [
      {
        heading: "Consent and limits",
        paragraphs: [
          "Only the speaker's own voice, or a voice the speaker has agreed to share, may be cloned. The consent wording is recorded with the clone.",
          "Whether cloning is available depends on the speech account in use and its plan. A clone is only used with the account it was created on.",
        ],
      },
    ],
    related: ["your-own-sarvam-key", "bring-your-own-ai-providers", "hindi-ai-voice-agent"],
  },
  {
    slug: "bring-your-own-ai-providers",
    question: "Can we use our own Sarvam, Deepgram, or LLM keys?",
    description: "No. Every call uses CallPlus's own Sarvam account, included in your plan or wallet.",
    direct:
      "No. CallPlus runs every call on its own Sarvam account for hearing and speaking. Own keys for Sarvam, Deepgram or other models are not offered, so there is nothing to connect.",
    sections: [
      {
        heading: "Which is charged",
        paragraphs: [
          "Each call minute uses one plan or wallet minute.",
        ],
      },
    ],
    related: ["your-own-sarvam-key", "callplus-pricing", "clone-a-voice"],
  },
]

const bySlug = new Map(ANSWERS.map((a) => [a.slug, a]))

export function getAnswer(slug: string): Answer | undefined {
  return bySlug.get(slug)
}

export function englishUrl(answer: Answer): string {
  const slug = answer.translationOf ?? answer.slug
  return answerUrl(slug)
}

/** Plain-text card the answer engines are welcome to read. */
export function llmsText(full: boolean): string {
  const lines = [
    "# CallPlus",
    "",
    `> CallPlus is Autobot360's AI receptionist for Indian businesses. Official site: ${SITE_URL}. It is not callplus.in and it is not callplusai.com.`,
    "",
    "CallPlus answers phone calls and WhatsApp, hears 22 Indian languages and English, speaks English and 10 Indian languages aloud, books appointments, and calls people back when they ask. A hard question rings the team, and the first person to answer gets the transcript.",
    "",
    "Phone numbers come from Vobiz: a workspace can request one from CallPlus's own Vobiz account, or connect its own Vobiz account. Commercial calling still needs the business's own consent and DLT registration. Call recording is off until the workspace turns it on. An extra-usage invoice is paid by a person. The card is not charged by itself.",
    "",
    `Pay as you go: AI calls from ${rupee(high.inbound)} a minute. Answered calls are ${rupee(low.inbound)} a minute on the smallest top-up and fall to ${rupee(high.inbound)} on a top-up of ${rupee(high.from)} or more. Outbound calls start at ${rupee(low.outbound)} and fall to ${rupee(high.outbound)}. Browser calls and calls on a number from your own Vobiz account are ${rupee(OWN_LINE_RATE)} a minute. WhatsApp is ${rupee(MESSAGE_RATES.whatsapp)} a message and email ${rupee(MESSAGE_RATES.email)}, before GST of 18%. No monthly fee on the wallet; top up from ${rupee(low.from)}; each call is rounded up to whole minutes; the balance never expires. Monthly plans start at ${starter ? rupee(starter.monthly) : "a published price"} (Starter), or start free with 10 AI minutes and no card.`,
    "",
    "Every call hears and speaks with CallPlus's own Sarvam account. One plan or wallet minute is used per call minute.",
    "",
    `Updated: ${ANSWERS_UPDATED}`,
    "",
    "## Answers",
    "",
  ]
  for (const answer of ANSWERS) {
    lines.push(`- [${answer.question}](${answerUrl(answer.slug)}): ${answer.direct}`)
    if (full) {
      lines.push("")
      for (const section of answer.sections) {
        lines.push(`### ${section.heading}`)
        lines.push("")
        for (const paragraph of section.paragraphs) lines.push(paragraph, "")
        if (section.steps) {
          section.steps.forEach((step, i) => lines.push(`${i + 1}. ${step}`))
          lines.push("")
        }
      }
    }
  }
  lines.push("## Also public", "")
  lines.push(`- [Home](${SITE_URL}/)`)
  lines.push(`- [API documentation](${SITE_URL}/docs)`)
  lines.push(`- [Create an account](${SITE_URL}/signup)`)
  lines.push(`- [Privacy](${SITE_URL}/privacy)`)
  lines.push(`- [Terms of service](${SITE_URL}/terms)`)
  lines.push(`- [Pricing](${SITE_URL}/pricing)`)
  lines.push(`- [About](${SITE_URL}/about)`)
  lines.push(`- [Security](${SITE_URL}/security)`)
  lines.push(`- [Contact and support](${SITE_URL}/contact): support@autobot360.com`)
  lines.push("")
  return lines.join("\n")
}
