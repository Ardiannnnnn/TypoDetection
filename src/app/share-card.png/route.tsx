import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export const dynamic = "force-static";

export async function GET() {
  const logo = await readFile(join(process.cwd(), "public", "paper", "brand", "halaman.svg"));
  return new ImageResponse(<div style={{
    display: "flex", flexDirection: "column", justifyContent: "space-between",
    width: "100%", height: "100%", background: "#f8faff", color: "#15233b", padding: "72px 82px",
  }}>
    <img alt="Check Your Paper" width={464} height={78} src={"data:image/svg+xml;base64," + logo.toString("base64")}/>
    <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", fontSize: 67, lineHeight: 1.2, letterSpacing: -2 }}>
      <span>Periksa ejaan dan huruf miring</span>
      <strong style={{ color: "#244ed4", marginTop: 12 }}>pada skripsi dan laporan PDF</strong>
    </div>
    <div style={{ display: "flex", borderTop: "1px solid #ced9f0", paddingTop: 22, fontSize: 28, color: "#244ed4" }}>
      checkyourpaper.jry.codes
    </div>
  </div>, { width: 1200, height: 630 });
}
