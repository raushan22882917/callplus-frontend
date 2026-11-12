// Languages an agent can be set to. Saaras hears all 23. Bulbul v3 speaks the
// ones marked spoken. The rest are still understood; voiceAs is the Bulbul
// voice the phone uses, matching speakable() in the API.

export type SarvamLanguage = {
  value: string
  label: string
  spoken: boolean
  voiceAs?: string
}

const SPOKEN: SarvamLanguage[] = [
  { value: "en-IN", label: "English (India)", spoken: true },
  { value: "hi-IN", label: "Hindi", spoken: true },
  { value: "bn-IN", label: "Bengali", spoken: true },
  { value: "gu-IN", label: "Gujarati", spoken: true },
  { value: "kn-IN", label: "Kannada", spoken: true },
  { value: "ml-IN", label: "Malayalam", spoken: true },
  { value: "mr-IN", label: "Marathi", spoken: true },
  { value: "od-IN", label: "Odia", spoken: true },
  { value: "pa-IN", label: "Punjabi", spoken: true },
  { value: "ta-IN", label: "Tamil", spoken: true },
  { value: "te-IN", label: "Telugu", spoken: true },
]

const HEARD: SarvamLanguage[] = [
  { value: "as-IN", label: "Assamese", spoken: false, voiceAs: "bn-IN" },
  { value: "brx-IN", label: "Bodo", spoken: false, voiceAs: "hi-IN" },
  { value: "doi-IN", label: "Dogri", spoken: false, voiceAs: "hi-IN" },
  { value: "ks-IN", label: "Kashmiri", spoken: false, voiceAs: "hi-IN" },
  { value: "kok-IN", label: "Konkani", spoken: false, voiceAs: "hi-IN" },
  { value: "mai-IN", label: "Maithili", spoken: false, voiceAs: "hi-IN" },
  { value: "mni-IN", label: "Manipuri", spoken: false, voiceAs: "bn-IN" },
  { value: "ne-IN", label: "Nepali", spoken: false, voiceAs: "hi-IN" },
  { value: "sa-IN", label: "Sanskrit", spoken: false, voiceAs: "hi-IN" },
  { value: "sat-IN", label: "Santali", spoken: false, voiceAs: "hi-IN" },
  { value: "sd-IN", label: "Sindhi", spoken: false, voiceAs: "hi-IN" },
  { value: "ur-IN", label: "Urdu", spoken: false, voiceAs: "hi-IN" },
]

export const SARVAM_LANGUAGES: SarvamLanguage[] = [...SPOKEN, ...HEARD]
export const SARVAM_SPOKEN_LANGUAGES = SPOKEN
export const SARVAM_HEARD_LANGUAGES = HEARD

// bulbul:v3 speaker names — case-sensitive, must be lowercase. A representative
// subset of the 30+ available; the backend accepts any valid Sarvam speaker
// name even if it's not in this shortlist.
export const SARVAM_VOICES: { value: string; label: string }[] = [
  { value: "priya", label: "Priya (Female, Neutral)" },
  { value: "shubh", label: "Shubh (Male, Neutral)" },
  { value: "ritu", label: "Ritu (Female, Warm)" },
  { value: "rahul", label: "Rahul (Male, Warm)" },
  { value: "kavya", label: "Kavya (Female, Expressive)" },
  { value: "aditya", label: "Aditya (Male, Professional)" },
  { value: "neha", label: "Neha (Female, Professional)" },
  { value: "kabir", label: "Kabir (Male, Deep)" },
]

export const DEFAULT_SARVAM_LANGUAGE = "en-IN"
export const DEFAULT_SARVAM_VOICE = "priya"

export function languageByCode(code: string | null | undefined): SarvamLanguage | undefined {
  return SARVAM_LANGUAGES.find((lang) => lang.value === code)
}

export function languageLabel(code: string | null | undefined): string {
  return languageByCode(code)?.label ?? (code || "")
}

/** The voice name when this language is heard but not spoken aloud. */
export function spokenVoiceLabel(code: string | null | undefined): string | null {
  const lang = languageByCode(code)
  if (!lang || lang.spoken || !lang.voiceAs) return null
  return languageLabel(lang.voiceAs)
}

export function languageVoiceNote(code: string | null | undefined): string {
  const lang = languageByCode(code)
  if (!lang) return "Callers can speak any of the 23 languages. This sets the agent's own language."
  if (lang.spoken) {
    return `Callers are heard in ${lang.label}, and the agent speaks ${lang.label} aloud.`
  }
  const voice = languageLabel(lang.voiceAs)
  const script = lang.voiceAs === "bn-IN" ? "Bengali script" : "Devanagari"
  return `Callers are heard in ${lang.label}. The phone says it with the ${voice} voice, written in ${script}.`
}

/** Languages an agent can use when Deepgram hears and ElevenLabs speaks. Mirrors INTERNATIONAL_LANGUAGES in the backend. */
export const INTERNATIONAL_LANGUAGES: SarvamLanguage[] = [
  ["en-US", "English (US)"], ["en-GB", "English (UK)"], ["en-AU", "English (Australia)"], ["es", "Spanish"], ["es-MX", "Spanish (Mexico)"],
  ["fr", "French"], ["de", "German"], ["it", "Italian"], ["pt", "Portuguese"], ["pt-BR", "Portuguese (Brazil)"], ["nl", "Dutch"],
  ["pl", "Polish"], ["ru", "Russian"], ["uk", "Ukrainian"], ["tr", "Turkish"], ["ar", "Arabic"], ["he", "Hebrew"], ["ja", "Japanese"],
  ["ko", "Korean"], ["zh", "Chinese"], ["id", "Indonesian"], ["ms", "Malay"], ["vi", "Vietnamese"], ["th", "Thai"], ["fil", "Filipino"],
  ["sv", "Swedish"], ["da", "Danish"], ["no", "Norwegian"], ["fi", "Finnish"], ["el", "Greek"], ["cs", "Czech"], ["ro", "Romanian"],
  ["hu", "Hungarian"], ["bg", "Bulgarian"],
].map(([value, label]) => ({ value, label, spoken: true }))
