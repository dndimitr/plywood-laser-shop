import type { MetadataRoute } from "next";
import { CANONICAL_SITE_URL } from "@/lib/seo";

const PRIVATE_PATHS = [
  "/admin",
  "/admin/",
  "/api/",
  "/cart",
  "/checkout",
  "/account",
  "/favorites",
  "/order/",
];

/** Specific bots use only their own group, so each one repeats the public allow. */
function crawlRule(userAgent: string) {
  return {
    userAgent,
    allow: "/",
    disallow: PRIVATE_PATHS,
  };
}

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      crawlRule("*"),
      crawlRule("OAI-SearchBot"),
      crawlRule("GPTBot"),
      crawlRule("ChatGPT-User"),
    ],
    sitemap: [
      `${CANONICAL_SITE_URL}/sitemap.xml`,
      `${CANONICAL_SITE_URL}/sitemap.txt`,
    ],
  };
}
