import { describe, expect, it } from "vitest"
import {
  SARVAM_HEARD_LANGUAGES,
  SARVAM_LANGUAGES,
  SARVAM_SPOKEN_LANGUAGES,
  languageLabel,
  languageVoiceNote,
  spokenVoiceLabel,
} from "./sarvam"

describe("Sarvam languages", () => {
  it("hears 23 and speaks 11, with a real voice for every other language", () => {
    expect(SARVAM_LANGUAGES).toHaveLength(23)
    expect(SARVAM_SPOKEN_LANGUAGES).toHaveLength(11)
    expect(SARVAM_HEARD_LANGUAGES).toHaveLength(12)
    const codes = new Set(SARVAM_LANGUAGES.map((lang) => lang.value))
    expect(codes.size).toBe(23)
    for (const lang of SARVAM_HEARD_LANGUAGES) {
      expect(lang.voiceAs === "hi-IN" || lang.voiceAs === "bn-IN").toBe(true)
    }
  })

  it("names a language and says which voice will speak it", () => {
    expect(languageLabel("hi-IN")).toBe("Hindi")
    expect(languageLabel("ne-IN")).toBe("Nepali")
    expect(languageLabel("xx-IN")).toBe("xx-IN")
    expect(spokenVoiceLabel("hi-IN")).toBeNull()
    expect(spokenVoiceLabel("ne-IN")).toBe("Hindi")
    expect(spokenVoiceLabel("as-IN")).toBe("Bengali")
    expect(languageVoiceNote("ta-IN")).toContain("speaks Tamil aloud")
    expect(languageVoiceNote("ne-IN")).toContain("Hindi voice")
    expect(languageVoiceNote("ne-IN")).toContain("Devanagari")
    expect(languageVoiceNote("as-IN")).toContain("Bengali voice")
    expect(languageVoiceNote("mni-IN")).toContain("Bengali script")
  })
})
