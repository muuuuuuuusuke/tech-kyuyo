import type { MetadataRoute } from "next";
import { OCCUPATIONS, PREF_SLUG } from "@/lib/wage";

const BASE_URL = "https://tech-kyuyo.vercel.app";

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();

  return [
    { url: BASE_URL, lastModified, changeFrequency: "monthly", priority: 1.0 },
    {
      url: `${BASE_URL}/shokushu`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    ...OCCUPATIONS.map((occ) => ({
      url: `${BASE_URL}/shokushu/${occ.key}`,
      lastModified,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
    // 職種 × 都道府県。統計が年1回しか更新されないので changeFrequency は yearly。
    ...OCCUPATIONS.flatMap((occ) =>
      Object.values(PREF_SLUG).map((slug) => ({
        url: `${BASE_URL}/shokushu/${occ.key}/${slug}`,
        lastModified,
        changeFrequency: "yearly" as const,
        priority: 0.5,
      })),
    ),
    {
      url: `${BASE_URL}/about`,
      lastModified,
      changeFrequency: "yearly",
      priority: 0.4,
    },
    {
      url: `${BASE_URL}/privacy`,
      lastModified,
      changeFrequency: "yearly",
      priority: 0.3,
    },
  ];
}
