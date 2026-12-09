import type { SearchTopic } from "@/lib/search-topics";
import type { ComparisonDetails } from "../comparison-details";

export interface Item {
  linkUnavailable?: boolean;
  id: string;
  title: string;
  description: string;
  website?: string;
  github?: string;
  category: string;
  tags: string[];
  topics: SearchTopic[];
  searchTerms?: string[];
  image?: string;
  domain?: string;
  isNew?: boolean;
  addedAt?: string;
  details?: ComparisonDetails;
}

export type RawItem = Omit<Item, "image" | "domain" | "isNew" | "details">;
