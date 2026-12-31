import { ImageResponse } from "next/og";
export const dynamic = "force-static";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export default function OgImage() {
  return new ImageResponse((
    <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", background: "#f1e3c8", color: "#3a2a1c", fontFamily: "Georgia, serif" }}>
      <div style={{ position: "absolute", left: 90, top: 80, width: 300, height: 380, background: "#fffdf6", transform: "rotate(-5deg)", display: "flex", flexDirection: "column", padding: 18, boxShadow: "6px 8px 0 rgba(58,42,28,.18)" }}>
        <div style={{ width: "100%", height: 290, background: "#f2d8a7", display: "flex", alignItems: "flex-end", justifyContent: "center" }}>
          <div style={{ width: 130, height: 130, borderRadius: 999, background: "#d97c4a", marginBottom: 60 }} />
        </div>
        <div style={{ fontSize: 34, marginTop: 18, textAlign: "center", color: "#5a4632" }}>subah wali chai</div>
      </div>
      <div style={{ position: "absolute", right: 110, bottom: 70, width: 330, background: "#f3d9d2", transform: "rotate(3deg)", display: "flex", flexDirection: "column", padding: 28, boxShadow: "6px 8px 0 rgba(58,42,28,.18)" }}>
        <div style={{ fontSize: 30, letterSpacing: 3, color: "#8a5a32" }}>IS SAAL BAS YE</div>
        <div style={{ fontSize: 44, marginTop: 10, lineHeight: 1.15 }}>Goa trip, group chat se bahar</div>
      </div>
      <div style={{ position: "absolute", left: 460, top: 150, display: "flex", flexDirection: "column" }}>
        <div style={{ fontSize: 30, letterSpacing: 4, color: "#8a5a32" }}>EK SCRAPBOOK, PURE SAAL KE LIYE</div>
        <div style={{ display: "flex", flexDirection: "column", fontSize: 96, fontWeight: 900, lineHeight: 1.05, marginTop: 14 }}><span>Jo chahiye,</span><span>chipka do.</span></div>
        <div style={{ fontSize: 38, color: "#a94e2c", marginTop: 22 }}>Vision Board — sirf tumhare phone par</div>
      </div>
    </div>
  ), size);
}
