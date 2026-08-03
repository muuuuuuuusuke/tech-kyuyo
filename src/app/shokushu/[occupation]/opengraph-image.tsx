import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import {
  META,
  OCCUPATIONS,
  annualIncome,
  getOccupation,
  getPrefectureStat,
  man,
  manYear,
  prefFullName,
  rankPrefectures,
} from "@/lib/wage";

export const alt = "職種別の給与相場";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export function generateStaticParams() {
  return OCCUPATIONS.map((o) => ({ occupation: o.key }));
}

export default async function Image({
  params,
}: {
  params: Promise<{ occupation: string }>;
}) {
  const { occupation } = await params;
  const occ = getOccupation(occupation);
  const stat = getPrefectureStat(occupation, "total", "全国");
  const font = await readFile(
    path.join(process.cwd(), "src/og/NotoSansJP-Bold.otf"),
  );
  const top3 = rankPrefectures(occupation, "total").slice(0, 3);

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
          padding: "64px 80px",
          fontFamily: "Noto",
        }}
      >
        <div style={{ fontSize: 30, color: "#626c75", letterSpacing: 2 }}>
          {`厚生労働省 ${META.survey}`}
        </div>
        <div style={{ fontSize: 66, fontWeight: 700, marginTop: 12 }}>
          {`${occ?.label.split("（")[0] ?? ""}の給与相場`}
        </div>
        <div style={{ display: "flex", alignItems: "baseline", marginTop: 18 }}>
          <div style={{ fontSize: 110, fontWeight: 700, color: "#4cc38a", letterSpacing: -3 }}>
            {stat ? `月${man(stat.scheduledMonthly)}` : ""}
          </div>
          <div style={{ fontSize: 34, color: "#9aa4ad", marginLeft: 26 }}>
            {stat ? `年収の目安 ${manYear(annualIncome(stat))}` : ""}
          </div>
        </div>
        <div style={{ display: "flex", marginTop: 30, fontSize: 32, color: "#9aa4ad" }}>
          {top3
            .map((r, i) => `${i + 1}位 ${prefFullName(r.pref)} ${man(r.stat.scheduledMonthly)}`)
            .join("　　")}
        </div>
        <div style={{ marginTop: "auto", fontSize: 26, color: "#626c75" }}>
          47都道府県のランキングと実際の給与分布 ｜ 技術職の給与相場ランキング
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [{ name: "Noto", data: font, weight: 700, style: "normal" }],
    },
  );
}
