"use client";

import Link from "next/link";
import { BookOpen, ChevronLeft, Globe2, Plus } from "lucide-react";
import AppearanceToggle from "./AppearanceToggle";
import { type Edition, labels } from "./design";

type Props = Edition & {
  section?: "" | "/guide" | "/upload";
  reset?: () => void;
  reading?: boolean;
  locked?: boolean;
};

export function Brand() {
  return <span className="brand" aria-hidden="true">
    {["", "-night"].map(tone => <img key={tone} alt="" width={395} height={64}
      className={tone ? "brand-night" : "brand-day"} src={`/paper/brand/halaman${tone}.svg`}/>)}
  </span>;
}

export default function SiteHeader(props: Props) {
  const { locale, section = "", reading, reset, locked } = props;
  const { en, say, link } = labels(props);
  const lang = en ? "id" : "en";
  const guide = section === "/guide";
  return <header className="site-head">
    <a className="skip" href="#main">{say("Ke isi utama", "Skip to content")}</a>
    <div className="head-line">
      {locked ? <Brand/> : <Link className="brand-link" href={link()} aria-label={say("Check Your Paper, beranda", "Check Your Paper, home")}>
        <Brand/>
      </Link>}
      <nav aria-label={say("Navigasi utama", "Main navigation")}>
        {!locked && <>
          <Link className={guide ? "nav-guide" : "nav-tool"} href={link()}
            aria-label={say("Periksa PDF", "Check PDF")} aria-current={section === "" ? "page" : undefined}>
            {guide && <ChevronLeft aria-hidden="true"/>}<span>{say("Periksa PDF", "Check PDF")}</span>
          </Link>
          <Link className={guide ? "nav-tool" : "nav-guide"} href={link("/guide")}
            aria-label={say("Panduan", "Guide")} aria-current={guide ? "page" : undefined}>
            <BookOpen aria-hidden="true"/><span>{say("Panduan", "Guide")}</span>
          </Link>
        </>}
        {!locked && <Link className="language" href={link(section,lang)} lang={lang} hrefLang={lang}
          aria-label={say("EN, switch to English", "ID, ganti ke bahasa Indonesia")}>
          <Globe2 aria-hidden="true"/>{lang.toUpperCase()}
        </Link>}
        <AppearanceToggle english={locale === "en"}/>
        {reading && reset && <button className="new-file" onClick={reset} aria-label={say("PDF baru", "New PDF")} title={say("PDF baru", "New PDF")}>
          <Plus aria-hidden="true"/><span>{say("PDF baru", "New PDF")}</span>
        </button>}
      </nav>
    </div>
  </header>;
}
