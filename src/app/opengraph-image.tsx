import { ImageResponse } from "next/og";

// Image OG (aperçu de partage / embed) — Coup n°4. Brandée S'investir.
export const runtime = "edge";
export const alt = "Simulateur Crypto — S'investir";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          height: "100%",
          width: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "80px",
          background: "linear-gradient(135deg, #080c16 0%, #00173f 100%)",
          color: "#ffffff",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ color: "#1098f7", fontSize: 30, letterSpacing: 6, textTransform: "uppercase" }}>
          S’investir · Simulateurs
        </div>
        <div style={{ fontSize: 92, fontWeight: 700, color: "#f8d047", marginTop: 16 }}>
          Simulateur Crypto
        </div>
        <div style={{ fontSize: 36, color: "#9ca3af", marginTop: 28, maxWidth: 920, lineHeight: 1.3 }}>
          Ce que ton investissement aurait réellement rapporté — sur les vrais prix historiques.
        </div>
      </div>
    ),
    { ...size },
  );
}
