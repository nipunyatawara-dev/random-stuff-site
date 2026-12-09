import { CATALOG_IMAGES } from "./catalog-images";
import { COMPARISON_DETAILS } from "./comparison-details";
import { isRecentlyAdded } from "@/lib/catalog-dates";
import { softwaresItems } from "./items/softwares";
import { websitesItems } from "./items/websites";
import { scriptsItems } from "./items/scripts";
import type { Item, RawItem } from "./items/types";

export type { Item, RawItem };

function extractDomain(rawUrl?: string): string {
  if (!rawUrl) return "";
  try {
    return new URL(rawUrl).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

const rawItems: RawItem[] = [
  ...softwaresItems,
  ...websitesItems,
  ...scriptsItems,
];

export const items: Item[] = rawItems.map((item) => ({
  ...item,
  image: CATALOG_IMAGES[item.id] || `/tool-icons/${item.id}.svg`,
  domain: extractDomain(item.website || item.github),
  details: COMPARISON_DETAILS[item.id],
  isNew: isRecentlyAdded(item.addedAt),
}));
