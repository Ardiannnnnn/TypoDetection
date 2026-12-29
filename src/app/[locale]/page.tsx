import ReviewWorkspace from "@/components/review/ReviewWorkspace";
import { edition, type PaperRoute } from "@/components/review/design";
import { buildSiteMetadata, buildWebApplicationJsonLd, serializeJsonLd } from "@/lib/site";

export async function generateMetadata(props: PaperRoute) {
  const { locale } = await edition(props);
  return buildSiteMetadata(locale, "");
}

export default async function Home(props: PaperRoute) {
  const config = await edition(props);
  return <>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(buildWebApplicationJsonLd(config.locale)) }}/>
    <ReviewWorkspace {...config} home/>
  </>;
}
