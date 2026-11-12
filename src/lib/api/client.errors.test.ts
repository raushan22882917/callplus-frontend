import { describe, expect, it } from "vitest"
import { AxiosError } from "axios"
import { getApiErrorMessage } from "./client"

function err(status: number | undefined, data?: unknown, message = "Request failed", code?: string) {
  const e = new AxiosError(message, code)
  if (status) e.response = { status, data, statusText: "", headers: {}, config: {} as never }
  return e
}

describe("getApiErrorMessage", () => {
  it("keeps a readable server message", () => {
    expect(getApiErrorMessage(err(400, { detail: "That phone number is already blocked." }))).toBe("That phone number is already blocked.")
  })
  it("explains an inactive Twilio account in plain words", () => {
    const detail = "HTTP 401 error: Unable to create record: authentication failed, account AC00000000000000000000000000000000 with status 4 is not active"
    const msg = getApiErrorMessage(err(502, { detail }))
    expect(msg).toMatch(/Twilio account/)
    expect(msg).not.toMatch(/AC0000|HTTP 401/)
  })
  it("explains being offline", () => {
    expect(getApiErrorMessage(err(undefined, undefined, "Network Error"))).toMatch(/internet connection/)
  })
  it("explains a slow request", () => {
    expect(getApiErrorMessage(err(undefined, undefined, "timeout of 30000ms exceeded", "ECONNABORTED"))).toMatch(/longer than usual/)
  })
  it("hides technical server text behind a status explanation", () => {
    expect(getApiErrorMessage(err(500, { detail: "Internal Server Error" }))).toMatch(/our side/)
    expect(getApiErrorMessage(err(403, { detail: "psycopg violates constraint" }))).toMatch(/permission/)
  })
  it("names the wallet problem on 402 and rate limits on 429", () => {
    expect(getApiErrorMessage(err(402, {}))).toMatch(/wallet/)
    expect(getApiErrorMessage(err(429, {}))).toMatch(/wait/)
  })
  it("turns validation arrays into field names", () => {
    const m = getApiErrorMessage(err(422, { detail: [{ loc: ["body", "phone_number"], msg: "Enter a valid number" }] }))
    expect(m).toBe("phone number: Enter a valid number")
  })
  it("falls back for unknown values", () => {
    expect(getApiErrorMessage("boom", "Could not save")).toBe("Could not save")
  })
})

describe("Meta errors", () => {
  it("explains a wrong business account ID without Graph API wording", () => {
    const m = getApiErrorMessage(err(502, { detail: "Saved as a draft, but not sent: Unsupported post request. Object with ID '1937681270281134' does not exist, cannot be loaded due to missing permissions, or does not support this operation. Please read the Graph API documentation at https://developers.facebook.com/docs/graph-api" }))
    expect(m).toMatch(/^Saved as a draft, but not sent: WhatsApp \(Meta\) could not find your Business account ID/)
    expect(m).not.toMatch(/Graph API|Object with ID/)
  })
})

describe("validation messages", () => {
  it("shows the app's own sentence without Pydantic's prefix or a field name", () => {
    const m = getApiErrorMessage(err(422, { detail: [{ loc: ["body", "phone"], msg: "Value error, Enter the phone number with its country code, like +919876543210." }] }))
    expect(m).toBe("Enter the phone number with its country code, like +919876543210.")
  })
})
