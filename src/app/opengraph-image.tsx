import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import { META, OCCUPATIONS, getPrefectureStat, man } from "@/lib/wage";

export const alt = "技術職の給与相場ランキング";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image() {
  const font = await readFile(
    path.join(process.cwd(), "src/og/NotoSansJP-Bold.otf"),
  );
  const rows = OCCUPATIONS.slice(0, 4).map((o) => ({
    label: o.label.split("（")[0],
    stat: getPrefectureStat(o.key, "total", "全国"),
  }));

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          background: "#14181c",
          color: "#e8ebee",
          padding: "70px 80px",
          fontFamily: "Noto",
        }}
      >
        <div style={{ fontSize: 32, color: "#626c75", letterSpacing: 2 }}>
          {`厚生労働省 ${META.survey}`}
        </div>
        <div style={{ fontSize: 76, fontWeight: 700, marginTop: 16, lineHeight: 1.3 }}>
          技術職の給与相場
        </div>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            marginTop: 36,
            fontSize: 36,
          }}
        >
          {rows.map(({ label, stat }) => (
            <div key={label} style={{ display: "flex", marginTop: 10 }}>
              <div style={{ width: 560, color: "#9aa4ad" }}>{label}</div>
              <div style={{ fontWeight: 700, color: "#4cc38a" }}>
                {stat ? `月${man(stat.scheduledMonthly)}` : ""}
              </div>
            </div>
          ))}
        </div>
        <div style={{ marginTop: "auto", fontSize: 28, color: "#626c75" }}>
          都道府県ランキングと、あなたの月給が下から何％かの計算
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [{ name: "Noto", data: font, weight: 700, style: "normal" }],
    },
  );
}
