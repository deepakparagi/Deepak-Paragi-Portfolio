import type { MetadataRoute } from "next";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: "https://deepakparagi.github.io/Deepak-Paragi-Portfolio/",
      lastModified: new Date("2026-12-22"),
      changeFrequency: "monthly",
      priority: 1,
    },
  ];
}
