import { describe, expect, it } from "vitest"
import { autoProgress, type FollowUp } from "./operations"

const fu = (over: Partial<FollowUp>): Pick<FollowUp, "channel" | "payload" | "status"> => ({
  channel: "auto", status: "pending", payload: { goal: "g" }, ...over,
})

describe("autoProgress", () => {
  it("says nothing for an ordinary follow-up", () => {
    expect(autoProgress(fu({ channel: "sms" }))).toBeNull()
  })
  it("says it is waiting before anything is sent", () => {
    expect(autoProgress(fu({}))).toBe("Waiting to be sent")
  })
  it("lists where it went and what did not work", () => {
    const f = fu({
      payload: {
        goal: "g",
        auto: {
          sent_at: "x",
          tried: [
            { channel: "whatsapp", ok: false, error: "closed", at: "t" },
            { channel: "sms", ok: true, at: "t" },
            { channel: "email", ok: true, at: "t" },
          ],
        },
      },
    })
    expect(autoProgress(f)).toBe("Sent on SMS, then email. WhatsApp did not work")
  })
  it("ends with why it stopped", () => {
    expect(autoProgress(fu({ status: "done", payload: { auto: { sent_at: "x", tried: [{ channel: "sms", ok: true, at: "t" }], result: "customer answered" } } })))
      .toBe("Sent on SMS. customer answered")
  })
})
