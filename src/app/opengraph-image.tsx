import { ImageResponse } from "next/og"

export const alt = "CallPlus: AI receptionist for calls and WhatsApp"
export const size = { width: 1200, height: 630 }
export const contentType = "image/png"

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center", padding: "0 90px", background: "radial-gradient(ellipse at 75% 40%, #123a8f 0%, #050505 60%)", color: "white", fontFamily: "sans-serif" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <div style={{ width: 64, height: 64, borderRadius: 16, background: "#2b84ff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 38 }}>☎</div>
          <div style={{ fontSize: 40, fontWeight: 600 }}>CallPlus</div>
        </div>
        <div style={{ marginTop: 44, fontSize: 78, fontWeight: 700, lineHeight: 1.04, letterSpacing: -2 }}>Every call answered.</div>
        <div style={{ marginTop: 20, fontSize: 34, color: "#a1a1aa" }}>AI receptionist for calls and WhatsApp, in 22 Indian languages and English.</div>
      </div>
    ),
    size,
  )
}
