/**
 * Public answers for search and for AI answer engines.
 * Every figure comes from the plan catalogue, the rate card, or the language list.
 * Nothing here claims a rank, a certificate, or a phone number we do not sell.
 */

import { TIERS } from "@/lib/plans"
import { MESSAGE_RATES, MINUTE_TIERS, OWN_LINE_RATE, ABROAD_RATE } from "@/lib/rates"
import { SARVAM_HEARD_LANGUAGES, SARVAM_SPOKEN_LANGUAGES, languageLabel } from "@/lib/sarvam"
import { SITE_URL } from "@/lib/seo"

export const ANSWERS_UPDATED = "2026-11-13"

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
          "CallPlus does not sell Indian mobile or landline numbers. A number is issued by Exotel after their KYC, or you connect a Twilio number you already have. CallPlus also does not claim to be a TRAI registrar. Commercial calling still needs the business's own consent and DLT registration.",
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
          "CallPlus भारतीय मोबाइल या लैंडलाइन नंबर नहीं बेचता। नंबर Exotel आपके खाते पर KYC के बाद देता है, या आप अपना Twilio नंबर जोड़ते हैं। व्यावसायिक कॉल के लिए सहमति और DLT पंजीकरण व्यवसाय की ज़िम्मेदारी है।",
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
          "A number you already have on Exotel or Twilio, a short page of prices and timings, and someone on the team whose phone can ring for a handover. Indian numbers are bought in Exotel, not inside CallPlus.",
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
          "Each agent has one language. Callers of that language are heard in it. If you also connect Deepgram and ElevenLabs, the agent can use languages outside this Indian list. Those voices are a separate choice, and they are billed on top when CallPlus supplies them.",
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
    description: `Answered calls ${rupee(high.inbound)} to ${rupee(low.inbound)} a minute. Plans from ${starter ? rupee(starter.monthly) : "a monthly fee"}. 10 free minutes, no card. Prices exclude GST.`,
    direct:
      `You can pay for what you use, or take a monthly plan. Answered calls start at ${rupee(low.inbound)} a minute and fall to ${rupee(high.inbound)} when the month's spend is high. Outbound calls start at ${rupee(low.outbound)} and fall to ${rupee(high.outbound)}. Browser calls and calls on a number connected through Exotel are ${rupee(OWN_LINE_RATE)} a minute, and calls to or from another country are ${rupee(ABROAD_RATE)} a minute. WhatsApp is ${rupee(MESSAGE_RATES.whatsapp)} a message, SMS ${rupee(MESSAGE_RATES.sms)}, and email ${rupee(MESSAGE_RATES.email)}. Monthly plans are Free, Starter ${starter ? rupee(starter.monthly) : ""}, Growth ${growth ? rupee(growth.monthly) : ""}, and Scale ${scale ? rupee(scale.monthly) : ""}. Prices exclude GST of 18%. The free plan includes 10 AI minutes and does not need a card.`,
    sections: [
      {
        heading: "Pay for what you use",
        paragraphs: [
          "The minute rate depends on spend in that month. A quiet month pays the top rate. A heavier month pays less per minute. Message prices do not change with the tier.",
        ],
        table: {
          caption: "Call minute rates before GST. The tier is the monthly spend that earns it.",
          headers: ["Monthly spend from", "Answered call, per minute", "Outbound call, per minute"],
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
    related: ["your-own-sarvam-key", "what-is-callplus", "set-up-callplus"],
  },
  {
    slug: "your-own-sarvam-key",
    question: "Can we use our own Sarvam key, or CallPlus voice?",
    description: "Use CallPlus voice and a plan or wallet minute is used. Use your own key for hearing, speaking, and the reply, and that call is not charged again.",
    direct:
      "Both. If CallPlus supplies the Sarvam voice, the call uses one plan minute or one wallet minute per call minute. If the workspace's own key does the hearing, the speaking, and the reply, that call is not charged against the plan or the wallet again.",
    sections: [
      {
        heading: "The two prices",
        paragraphs: [
          "CallPlus voice is available when the platform Sarvam key is set. You do not have to bring a key to start.",
          "Your own key means you pay Sarvam yourself. The saving applies only when all three parts, hearing, speaking, and the reply, are on your keys. If any one of them is still on CallPlus, the call minute is charged.",
          "Deepgram or ElevenLabs supplied by CallPlus is extra on top of the minute. Twilio is always your own account. CallPlus does not share a platform Twilio number.",
        ],
      },
    ],
    related: ["callplus-pricing", "hindi-ai-voice-agent", "connect-your-own-number"],
  },
  {
    slug: "connect-your-own-number",
    question: "How do we connect an Indian phone number?",
    description: "Connect a number already on your Exotel account, or a Twilio number you own. CallPlus does not sell Indian numbers.",
    direct:
      "CallPlus does not sell Indian numbers. Connect one that is already on your Exotel account, or a Twilio number you already own. CallPlus can list the numbers on that Exotel account so you can add one. Buying the number happens in Exotel, after their KYC.",
    sections: [
      {
        heading: "Exotel",
        paragraphs: [
          "Add the Exotel API key, token, account SID, and subdomain for the workspace. CallPlus then reads the incoming numbers on that account. Choose one and it is used here. The number stays on your Exotel account.",
        ],
      },
      {
        heading: "Twilio",
        paragraphs: [
          "Twilio is bring-your-own as well. The workspace connects its own Twilio account. CallPlus does not place those calls through a shared platform account.",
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
            ["Number", "From your telecom", "Your Exotel or Twilio number"],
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
      "Create the account, connect an Exotel or Twilio number you already have, write what the agent may say, and upload your prices and timings. Then place a test call. The free start is 10 AI minutes and does not ask for a card.",
    sections: [
      {
        heading: "The order that works",
        paragraphs: ["Nothing is dialled to a real customer until you point a number at an agent and turn it on."],
        steps: [
          "Create the workspace. The free plan starts with 10 AI minutes and no card.",
          "Connect Exotel or Twilio. Add a number that is already on that account.",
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
    slug: "call-from-abroad-in-the-browser",
    question: "Can people outside India call us without a phone number?",
    description: "Yes. A workspace can share a Call us link. Callers talk to the AI agent from their browser, from any country, with no phone number and no app.",
    direct:
      "Yes. A workspace can publish a Call us link or button. A caller anywhere in the world opens it, allows the microphone, and talks to the AI agent in the browser. No phone number, no app, and no international calling charge for the caller.",
    sections: [
      {
        heading: "How it works",
        paragraphs: [
          "The call runs over the internet, so it does not use an Indian number or a carrier. The same agent, knowledge, and handover rules apply as on a phone call.",
          "Browser calls count as call minutes on the workspace's plan or wallet, like any other call.",
        ],
      },
    ],
    related: ["what-is-callplus", "human-handoff", "callplus-pricing"],
  },
  {
    slug: "clone-a-voice",
    question: "Can the AI agent speak in our own voice?",
    description: "Yes. Record a short sample with consent and the agent can speak in that voice, using ElevenLabs or Sarvam voice cloning.",
    direct:
      "Yes. A workspace member records a short reading in the dashboard, confirms that the speaker consents, and the agent can then speak in that voice. Cloning is available through ElevenLabs or Sarvam, and each clone belongs to one workspace.",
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
    question: "Can we use our own ElevenLabs, Deepgram, or LLM keys?",
    description: "Yes. Connect your own ElevenLabs, Deepgram, Sarvam, or any OpenAI-compatible model, or use the accounts CallPlus supplies.",
    direct:
      "Yes. Each workspace chooses, per provider, between accounts CallPlus supplies and its own keys. Own keys can be ElevenLabs or Sarvam for speaking, Deepgram or Sarvam for hearing, and any OpenAI-compatible model for the reply.",
    sections: [
      {
        heading: "Which is charged",
        paragraphs: [
          "On your own key you pay that provider directly. When CallPlus supplies a premium provider, the call uses extra plan or wallet minutes, shown before you switch.",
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
    "It does not sell Indian phone numbers. Those come from the workspace's own Exotel account after Exotel's KYC, or from a Twilio account the workspace already has. Commercial calling still needs the business's own consent and DLT registration. Call recording is off until the workspace turns it on. An extra-usage invoice is paid by a person. The card is not charged by itself.",
    "",
    `Pay as you go: answered calls start at ${rupee(low.inbound)} a minute and fall to ${rupee(high.inbound)} when the month is heavy. Outbound calls start at ${rupee(low.outbound)} and fall to ${rupee(high.outbound)}. Browser calls and calls on a number connected through Exotel are ${rupee(OWN_LINE_RATE)} a minute, and calls to or from another country are ${rupee(ABROAD_RATE)} a minute. WhatsApp is ${rupee(MESSAGE_RATES.whatsapp)}, SMS ${rupee(MESSAGE_RATES.sms)}, email ${rupee(MESSAGE_RATES.email)}, before GST of 18%. Monthly plans start at ${starter ? rupee(starter.monthly) : "a published price"} (Starter), or start free with 10 AI minutes and no card.`,
    "",
    "If CallPlus supplies Sarvam, one plan or wallet minute is used per call minute. If the workspace's own key does the hearing, the speaking, and the reply, that call is not charged again.",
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
