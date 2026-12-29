import type { Metadata } from "next";
import {
  buildBreadcrumbJsonLd,
  buildSiteMetadata,
  serializeJsonLd,
} from "@/lib/site";
import ReviewWorkspace from "@/components/review/ReviewWorkspace";
import { edition, type PaperRoute } from "@/components/review/design";

export async function generateMetadata(props: PaperRoute): Promise<Metadata> {
  const { locale } = await edition(props);
  return buildSiteMetadata(locale, "/upload");
}

export default async function UploadPage(props: PaperRoute) {
  const { locale, design } = await edition(props);
  const en = locale === "en";
  const breadcrumb = buildBreadcrumbJsonLd(locale, [
    { name: "Check Your Paper", path: "" },
    { name: en ? "Review your PDF" : "Periksa PDF", path: "/upload" },
  ]);
  return <>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumb) }}/>
    <ReviewWorkspace locale={locale} design={design} />
  </>;
}
