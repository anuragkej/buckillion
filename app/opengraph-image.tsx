import { ImageResponse } from "next/og";

export const alt = "Buckillion, the daily Ohio State descent";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          background: "linear-gradient(180deg, #8ecaf0 0%, #e7f5fb 40%, #0b1220 40%, #0b1220 100%)",
          padding: "68px 72px",
        }}
      >
        <div style={{ display: "flex", fontSize: 28, letterSpacing: 8, color: "#6e0000" }}>
          THE DAILY DESCENT
        </div>
        <div style={{ display: "flex", fontSize: 92, color: "#bb0000", marginTop: 16 }}>BUCKILLION</div>
        <div style={{ display: "flex", fontSize: 30, color: "#1d3550", marginTop: 12 }}>
          7 prompts · 25 seconds · rarer answers sink deeper
        </div>
        <div style={{ display: "flex", marginTop: "auto", fontSize: 24, color: "#d5dbe6" }}>
          Fan-made. Not affiliated with The Ohio State University.
        </div>
      </div>
    ),
    { ...size },
  );
}
