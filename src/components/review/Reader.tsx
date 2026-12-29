"use client";

import { useEffect, useRef, useState } from "react";
import { useTheme } from "next-themes";
import {
  ArrowRight, ChevronLeft, ChevronRight, CircleHelp, Download, ExternalLink,
  FileText, Italic, List, RefreshCw, Search, SpellCheck, X,
} from "lucide-react";
import { apiUrl, fetchFindings } from "@/service/uploadService";
import type { CheckResult, FindingItem, FindingsResponse, FindingType } from "@/types/upload";
import { type Edition, labels } from "./design";
import PageViewer from "./PageViewer";
import ReviewInfo from "./ReviewInfo";

type Props = Edition & { job: string; name: string; result: CheckResult; initialFilter?: FindingType };
type Filter = FindingType | "";
const size = 20;

function Finding({ item, selected, onSelect, showPage, ...config }: Edition & {
  item: FindingItem; selected: boolean; onSelect: () => void; showPage: () => void;
}) {
  const { say } = labels(config);
  const { type, page, target, excerpt } = item;
  const prefix = "Dugaan salah ejaan: " + target + "; acuan: ";
  const suggestion = type === "spelling" && item.message?.startsWith(prefix) && !item.message.includes("\n")
    ? item.message.slice(prefix.length).trim() : undefined;
  const entry = useRef<HTMLLIElement>(null);
  useEffect(() => {
    if (selected) entry.current?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [selected]);
  const category = type === "missing_italic" ? say("Cetak miring", "Italicize")
    : type === "spelling" ? say("Ejaan", "Spelling") : say("Tinjau", "Review");
  return <li ref={entry} data-kind={type ?? "review"} data-current={selected || undefined}>
    <button className="finding" aria-expanded={selected} onClick={onSelect}>
      <span className="finding-icon">
        {type === "missing_italic" ? <Italic aria-hidden="true"/> :
          type === "spelling" ? <SpellCheck aria-hidden="true"/> : <CircleHelp aria-hidden="true"/>}
      </span>
      <span className="finding-body">
        <strong dir="auto">{target}</strong>
        {suggestion ? <span className="suggestion"><ArrowRight aria-hidden="true"/>
          <span className="sr-only">{say("Saran", "Suggestion")}</span>{suggestion}</span> : <span>{category}</span>}
      </span>
      <span className="finding-page">{say("Hal. ", "p. ")}{page}</span>
    </button>
    {selected && <div className="context">
      {excerpt && typeof excerpt.before === "string" && typeof excerpt.after === "string"
        ? <p lang="id">{excerpt.before}<mark>{target}</mark>{excerpt.after}</p>
        : <p>{type === "spelling" ? say("Cek ejaan sesuai konteks kalimat.", "Check the spelling in context.")
          : type === "missing_italic" ? say("Periksa apakah istilah ini perlu dicetak miring.", "Check if this term needs italics.")
          : say("Bukti belum cukup untuk menandai kata ini. Periksa konteksnya di halaman terkait.",
            "There is too little evidence to highlight this word. Check its context on the page.")}</p>}
      <button className="text-link jump-mobile" onClick={showPage}>
        {say("Lihat di PDF", "View in PDF")}<ChevronRight aria-hidden="true"/>
      </button>
    </div>}
  </li>;
}

export default function Reader({ job, name, result, initialFilter, ...config }: Props) {
  const { say } = labels(config);
  const { resolvedTheme } = useTheme();
  const [filter, setFilter] = useState<Filter>(initialFilter ?? "");
  const [page, setPage] = useState(1);
  const [pdfPage, setPdfPage] = useState(1);
  const [mobilePdf, setMobilePdf] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [batch, setBatch] = useState<{ filter: Filter; search: string; data: FindingsResponse }>();
  const response = batch?.filter === filter && batch.search === search ? batch.data : undefined;
  const findings = response?.page === page ? response : undefined;
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);
  const [selected, setSelected] = useState<FindingItem | null>(null);
  const list = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const pdfButton = useRef<HTMLButtonElement>(null);
  const number = new Intl.NumberFormat(config.locale);
  const unreadable = result.coverage?.unreadable_pages || 0;
  const total = result.evaluation;
  const types = [
    ["spelling", say("Ejaan", "Spelling"), total.spelling_findings_count],
    ["missing_italic", say("Miring", "Italics"), total.italic_findings_count],
    ["review", say("Tinjau", "Review"), total.review_count],
  ] as const;
  const pages = Math.ceil((response?.total || 0) / size);
  const download = apiUrl("/download/" + encodeURIComponent(job));
  const options = new URLSearchParams({ gaya: config.design, tema: resolvedTheme === "dark" ? "dark" : "light" });
  const report = apiUrl("/report/" + encodeURIComponent(job)) + "?" + options;

  useEffect(() => {
    if (searchOpen) field.current?.focus();
  }, [searchOpen]);
  useEffect(() => {
    if (query.trim() === search) return;
    const timer = setTimeout(() => {
      setPage(1);
      setSearch(query.trim());
    }, 250);
    return () => clearTimeout(timer);
  }, [query, search]);
  useEffect(() => {
    const controller = new AbortController();
    setFailed(false);
    setSelected(null);
    list.current?.scrollTo(0, 0);
    void fetchFindings(job, { page, pageSize: size, type: filter, q: search, signal: controller.signal })
      .then(data => { if (!controller.signal.aborted) setBatch({ filter, search, data }); })
      .catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => controller.abort();
  }, [job, filter, page, search, retry]);

  function closeSearch() {
    setSearchOpen(false);
    setQuery("");
    if (search) { setSearch(""); setPage(1); }
    opener.current?.focus();
  }

  function chooseFilter(value: Filter) {
    setFilter(current => current === value ? "" : value);
    setPage(1);
  }

  const heading = filter === "review" ? say("Perlu ditinjau", "Needs review")
    : config.design === "sunting" ? say("Catatan", "Notes") : say("Temuan", "Findings");
  const searchLabel = filter === "review" ? say("Cari di tinjauan", "Search review items") : say("Cari temuan", "Search findings");
  const title = say("Hasil pemeriksaan", "Review results");
  const empty = search ? say("Tidak ada hasil yang cocok.", "No results match your search.")
    : filter === "review" ? say("Tidak ada kata yang perlu ditinjau.", "No words need further review.")
    : filter ? say("Tidak ada temuan di kategori ini.", "No findings in this category.")
    : say("Tidak ada bagian yang ditandai.", "No passages were highlighted.");

  return <>
    <div className="doc-bar">
      <div className="doc-title">
        <h1 title={name}><span className="sr-only">{title + ". "}</span><bdi>{name || title}</bdi></h1>
        <ReviewInfo {...config} name={name} result={result}/>
      </div>
      <div className="file-actions">
        <a className="report-link" href={report} target="_blank" rel="noopener noreferrer">
          {say("Laporan", "Report")}<ExternalLink aria-hidden="true"/>
        </a>
        <a className="primary download" href={download}>
          <Download aria-hidden="true"/>{say("Unduh PDF", "Download PDF")}
        </a>
      </div>
    </div>
    <div className="mobile-switch">
      <button aria-pressed={!mobilePdf} onClick={() => setMobilePdf(false)}><List aria-hidden="true"/>{say("Temuan", "Findings")}</button>
      <button ref={pdfButton} aria-pressed={mobilePdf} onClick={() => setMobilePdf(true)}><FileText aria-hidden="true"/>PDF</button>
    </div>
    <div className="reader" data-mobile={mobilePdf ? "pdf" : "findings"}>
      <aside className="notes" aria-label={heading}>
        <div className="note-head">
          <h2>{heading}</h2>
          <button className="icon-button" onClick={() => searchOpen ? closeSearch() : setSearchOpen(true)}
            ref={opener} aria-label={searchOpen ? say("Tutup pencarian","Close search") : searchLabel}
            title={searchOpen ? say("Tutup pencarian","Close search") : searchLabel} aria-expanded={searchOpen}>
            {searchOpen ? <X aria-hidden="true"/> : <Search aria-hidden="true"/>}
          </button>
        </div>
        {searchOpen && <label className="search-box">
          <span>{searchLabel}</span>
          <input type="search" ref={field} value={query} maxLength={160} onChange={event => setQuery(event.target.value)}
            onKeyDown={event => { if (event.key === "Escape") { event.preventDefault(); closeSearch(); } }}/>
        </label>}
        <div className="filters" role="group" data-long={types.some(([, , count]) => count > 9) || undefined}
          aria-label={say("Kategori dan jumlah dalam dokumen", "Categories and document totals")}>
          {types.map(([key, label, count]) => <button key={key} data-kind={key} aria-pressed={filter === key}
            onClick={() => chooseFilter(key)}>
            <span>{label}</span><strong>{number.format(count)}</strong>
          </button>)}
        </div>
        {unreadable > 0 && <p className="reader-warning">
          {number.format(unreadable) + say(" halaman tanpa teks yang bisa diperiksa.",
            unreadable === 1 ? " page without readable text." : " pages without readable text.")}
        </p>}
        <div className="list-scroll" ref={list} aria-busy={!failed && !findings} tabIndex={0} role="region" aria-label={say("Daftar temuan", "Findings list")}>
          {failed ? <div className="empty" role="alert">
            <p>{say("Temuan belum bisa dimuat.", "Could not load findings.")}</p>
            <button className="outline" onClick={() => setRetry(n => n + 1)}><RefreshCw aria-hidden="true"/>{say("Coba lagi", "Retry")}</button>
          </div> : !findings ? <p className="empty" role="status">{say("Memuat temuan…", "Loading findings…")}</p>
          : <>
            {(filter || search) && <div className="list-filter">
              <span role="status">{number.format(findings.total) + say(" hasil", " results")}</span>
              {filter && <button className="text-link" onClick={() => chooseFilter("")}>
                {say("Semua tanda", "All highlights")}</button>}
            </div>}
            {!findings.items.length ? <div className="empty">
              <p role="status">{empty}</p>
              {search ? <button className="text-link" onClick={closeSearch}>{say("Hapus pencarian", "Clear search")}</button>
                : !filter && total.review_count > 0 ?
                <button className="text-link" onClick={() => chooseFilter("review")}>{say("Lihat tinjauan", "See review items")}</button> : null}
            </div> :
              <ul className="findings">
                {findings.items.map((item, index) => <Finding key={index} {...config} item={item}
                  selected={selected === item} onSelect={() => {
                    setSelected(selected === item ? null : item);
                    setPdfPage(item.page);
                  }} showPage={() => {
                    setPdfPage(item.page);
                    setMobilePdf(true);
                    pdfButton.current?.focus();
                  }}/>)}
              </ul>}
          </>}
        </div>
        {pages > 1 && <div className="pagination">
          <button className="icon-button" disabled={page === 1 || !findings} onClick={() => setPage(current => current - 1)}
            aria-label={say("Temuan sebelumnya", "Previous findings")}><ChevronLeft aria-hidden="true"/></button>
          <span aria-live="polite">{findings && <>{number.format((page - 1) * size + 1)}–{number.format(Math.min(page * size, findings.total))}
            {say(" dari ", " of ")}{number.format(findings.total)}</>}</span>
          <button className="icon-button" disabled={page >= pages || !findings} onClick={() => setPage(current => current + 1)}
            aria-label={say("Temuan berikutnya", "Next findings")}><ChevronRight aria-hidden="true"/></button>
        </div>}
      </aside>
      <PageViewer {...config} job={job} page={pdfPage} total={result.total_pages} filter={filter}
        selected={selected} visible={mobilePdf} turn={next => { setSelected(null); setPdfPage(next); }}/>
    </div>
  </>;
}
