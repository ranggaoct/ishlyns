import { ImageResponse } from "next/og";
import { DEFAULT_BRAND, HEX_RE } from "@/lib/brand/color";

export const OG_SIZE = { width: 1200, height: 630 };

/**
 * The shared social card: brand-colour background, site name, an eyebrow
 * label and a large title. Uses the Geist font bundled with next/og.
 */
export function ogCard({
  brandHex,
  siteName,
  eyebrow,
  title,
  footer,
}: {
  brandHex: string;
  siteName: string;
  eyebrow: string;
  title: string;
  footer?: string;
}) {
  const bg = HEX_RE.test(brandHex) ? brandHex : DEFAULT_BRAND;
  const size = title.length > 70 ? 56 : title.length > 40 ? 68 : 80;
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: 72,
        background: bg,
        color: "#FFFFFF",
        backgroundImage:
          "radial-gradient(rgba(255,255,255,0.18) 1.5px, transparent 1.5px)",
        backgroundSize: "28px 28px",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
        <div
          style={{
            width: 44,
            height: 44,
            borderRadius: 999,
            background: "#C8F560",
            display: "flex",
          }}
        />
        <span style={{ fontSize: 34, letterSpacing: -0.5 }}>{siteName}</span>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
        <span
          style={{
            display: "flex",
            alignSelf: "flex-start",
            fontSize: 22,
            letterSpacing: 2,
            textTransform: "uppercase",
            background: "#C8F560",
            color: "#09090B",
            padding: "8px 18px",
            borderRadius: 999,
          }}
        >
          {eyebrow}
        </span>
        <span
          style={{
            fontSize: size,
            lineHeight: 1.08,
            letterSpacing: -2,
            maxWidth: 1000,
          }}
        >
          {title}
        </span>
      </div>
      <span style={{ fontSize: 24, opacity: 0.85 }}>{footer ?? ""}</span>
    </div>,
    OG_SIZE,
  );
}
