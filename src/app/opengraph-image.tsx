import { ImageResponse } from "next/og";
export const dynamic = "force-static";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export default function OgImage() {
  return new ImageResponse((<div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", background: "#f3e7cf", color: "#3d2c1e", fontFamily: "Georgia, serif" }}>
    <div style={{ fontSize: 90 }}>📌🌅✨</div>
    <div style={{ fontSize: 84, fontStyle: "italic", fontWeight: 900 }}>Keep what matters in sight.</div>
    <div style={{ fontSize: 36, color: "#b5522f", marginTop: 16 }}>Vision Board · notes, photos, and goals</div>
  </div>), size);
}
