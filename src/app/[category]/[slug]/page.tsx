import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { items } from "@/data/items";
import { getItems } from "@/lib/items-server";
import {
  findToolByCleanPath,
  getToolCategorySlug,
  getToolCleanPath,
  getToolSlug,
} from "@/lib/catalog-url";
import { SITE_URL } from "@/lib/site";
import PageClientWrapper from "@/components/PageClientWrapper";
import ClientPageLayout from "@/components/ClientPageLayout";

export const dynamicParams = false;

export function generateStaticParams() {
  return items.map((item) => ({
    category: getToolCategorySlug(item.category),
    slug: getToolSlug(item),
  }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ category: string; slug: string }>;
}): Promise<Metadata> {
  const { category, slug } = await params;
  const item = findToolByCleanPath(`/${category}/${slug}`, items);
  if (!item) return {};
  const cleanPath = getToolCleanPath(item);
  return {
    title: { absolute: "RANDOM STUFF" },
    description: item.description,
    alternates: { canonical: cleanPath },
    openGraph: {
      title: `${item.title} | RANDOM STUFF`,
      description: item.description,
      url: `${SITE_URL}${cleanPath}`,
    },
    twitter: {
      title: `${item.title} | RANDOM STUFF`,
      description: item.description,
    },
  };
}

export default async function CleanToolRoutePage({
  params,
}: {
  params: Promise<{ category: string; slug: string }>;
}) {
  const { category, slug } = await params;
  const item = findToolByCleanPath(`/${category}/${slug}`, items);
  if (!item) notFound();
  const catalogItems = await getItems();

  return (
    <PageClientWrapper>
      <ClientPageLayout items={catalogItems} />
      <noscript>
        <p className="content-page">
          View <Link href={`/tools/${item.id}`}>{item.title}</Link> without
          JavaScript.
        </p>
      </noscript>
    </PageClientWrapper>
  );
}
