import { ImageResponse } from "next/og";

export const runtime = "edge";
export const alt = "Suriix Clinic — Clinic Management Platform";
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
          justifyContent: "space-between",
          padding: "64px 76px",
          color: "#ffffff",
          background: "linear-gradient(135deg, #170b24 0%, #3a1550 52%, #6b2d80 100%)",
          fontFamily: "Arial, sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
          <div
            style={{
              width: 76,
              height: 76,
              borderRadius: 24,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              background: "linear-gradient(145deg, #ffffff 0%, #e8d9f4 100%)",
              color: "#54206c",
              fontSize: 58,
              fontWeight: 700,
            }}
          >
            S
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontSize: 34, fontWeight: 700, letterSpacing: 1 }}>
              SURIIX
            </div>
            <div style={{ fontSize: 19, color: "#e4c9ef", letterSpacing: 5 }}>
              DIGITAL SOLUTIONS
            </div>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div style={{ fontSize: 72, fontWeight: 700, letterSpacing: -2 }}>
            Suriix Clinic
          </div>
          <div style={{ fontSize: 34, color: "#f0dff7" }}>
            Clinic Management Platform
          </div>
          <div style={{ fontSize: 27, color: "#e5cdeF" }}>
            نظام رقمي متكامل لإدارة العيادات والمراكز الطبية
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderTop: "1px solid rgba(255,255,255,0.25)",
            paddingTop: 24,
            color: "#eadcf0",
            fontSize: 23,
          }}
        >
          <div>clinic.suriix.com</div>
          <div style={{ color: "#ffffff", fontWeight: 600 }}>A Suriix Product</div>
        </div>
      </div>
    ),
    { ...size }
  );
}
