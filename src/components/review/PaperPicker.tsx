"use client";

import { useState, type ReactNode } from "react";
import { ArrowRight, ArrowUpRight, FileText, FileUp, FolderOpen, Upload } from "lucide-react";
import type { FindingType } from "@/types/upload";
import { labels, type Edition } from "./design";
import type { Review } from "./useReview";
import ReviewSymbol from "./ReviewSymbol";
import ReviewHome from "./ReviewHome";

type Props = Edition & {
  home: boolean;
  open: () => void;
  review: Review;
  children: ReactNode;
};

function SampleText({ marked, focus, ...config }: Edition & { marked: boolean; focus?: FindingType }) {
  const { say } = labels(config);
  return <div className="sample-text">
    <h2 lang="id">Metode Penelitian</h2>
    <div lang="id">
      {(!focus || focus === "spelling") && <p>Validasi data <mark data-kind={marked ? "spelling" : undefined}>di lakukan</mark> sebelum proses analisis untuk menjaga konsistensi.</p>}
      {(!focus || focus === "missing_italic") && <p>Pengolahan data menggunakan <mark data-kind={marked ? "missing_italic" : undefined}>software</mark> yang mendukung analisis penelitian.</p>}
      {focus === "review" && <p>Penanda <mark data-kind="review">zqxv</mark> pada data dicatat untuk ditinjau sebelum penyusunan laporan.</p>}
    </div>
    {!focus && marked && <span className="sr-only">{say("Saran ejaan untuk di lakukan adalah dilakukan. Cetak miring software.", "Write di lakukan as dilakukan. Italicize software.")}</span>}
    {focus && <p className="sample-tip">
      {focus === "spelling" ? <>{say("Tulis", "Write")} <strong lang="id">dilakukan</strong> {say("serangkai.", "as one word.")}</>
        : focus === "missing_italic" ? <>{say("Cetak miring", "Italicize")} <i lang="en">software</i>.</>
        : say("Periksa apakah zqxv adalah kode yang benar.", "Check whether zqxv is the intended code.")}
    </p>}
  </div>;
}

function SampleChoices({ review, ...config }: Edition & { review: Review }) {
  const { say } = labels(config);
  const options: [FindingType, string, ReactNode][] = [
    ["spelling", say("Ejaan", "Spelling"), <span key="spelling" lang="id">di lakukan <ArrowRight aria-hidden="true"/> dilakukan</span>],
    ["missing_italic", say("Huruf miring", "Italics"), <span key="italic" lang="en">software <ArrowRight aria-hidden="true"/> <i>software</i></span>],
    ["review", say("Tinjau", "Review"), <span key="review">{say("Kata yang belum dikenali", "Unrecognized words")}</span>],
  ];
  return <div className="sample-choices">
    {options.map(([kind, title, example]) => <button key={kind} className="sample-choice" data-kind={kind}
      disabled={review.access !== "enabled"} onClick={() => review.choose("example", kind)}>
      <ReviewSymbol kind={kind}/>
      <strong><span className="sr-only">{say("Buka contoh ", "See example of ")}</span>{title}</strong>
      {example}
      <ArrowUpRight aria-hidden="true"/>
    </button>)}
  </div>;
}

function DocumentIcon({ blue = false }: { blue?: boolean }) {
  return <svg className="upload-icon" width="76" height="72" viewBox="0 0 76 72" fill="none" aria-hidden="true">
    <path fill="currentColor" opacity=".17" d="M16 13 44 6a5 5 0 0 1 6 4l10 41a5 5 0 0 1-4 6l-28 7a5 5 0 0 1-6-4L12 19a5 5 0 0 1 4-6Z"/>
    <path fill="var(--panel)" stroke="currentColor" strokeWidth="2.6" d="M26 9h23l13 13v35a5 5 0 0 1-5 5H26a5 5 0 0 1-5-5V14a5 5 0 0 1 5-5Z"/>
    <path fill="currentColor" d="M48 9v10a4 4 0 0 0 4 4h10Z"/>
    <path stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round"
      d={blue ? "M31 28h15m-15 8h21m-21 8h13" : "M41.5 48V29m-8 8 8-8 8 8M32 54h19"}/>
    {blue && <><circle cx="56" cy="54" r="13" fill="currentColor"/><path stroke="var(--panel)" strokeWidth="2.5"
      strokeLinecap="round" strokeLinejoin="round" d="M56 60V48m-5 5 5-5 5 5"/></>}
  </svg>;
}

export default function PaperPicker({ home, open, review, children, ...config }: Props) {
  const { say } = labels(config);
  const { design } = config;
  const [marked, setMarked] = useState(true);
  const [sample, setSample] = useState<FindingType | null>(null);
  const examples: [FindingType, string][] = [
    ["spelling", say("Ejaan", "Spelling")],
    ["missing_italic", say("Huruf miring", "Italics")],
    ["review", say("Tinjau", "Review")],
  ];
  const ready = review.access === "enabled";
  const limit = say("Maksimal 500 MiB", "Up to 500 MiB");
  const selectText = review.access === "loading" ? say("Menghubungkan…", "Connecting…") : say("Pilih file PDF", "Choose PDF file");
  const pick = <button className="primary choose" disabled={!ready} onClick={open}>
    {design === "lembar" ? <FolderOpen aria-hidden="true"/> : design === "sunting" && <Upload aria-hidden="true"/>}
    {selectText}
    {design === "ruang" && <ArrowRight aria-hidden="true"/>}
  </button>;
  const openSample = <button className={design === "ruang" ? "example primary" : "example"} disabled={!ready}
    onClick={() => review.choose("example")}>
    {say("Buka contoh PDF", "Open sample PDF")}<ArrowRight aria-hidden="true"/>
  </button>;
  const title = home ? say("Periksa ejaan PDF", "Check PDF spelling") : say("Periksa PDF baru", "Check a new PDF");

  if (design === "ruang" && home) return <ReviewHome {...config} review={review} open={open} selectText={selectText}>
    {children}
  </ReviewHome>;

  if (design === "sunting") return <div className="tools">
    <h1>{title}</h1>
    <p className="lede">{say("Temukan salah ketik dan istilah yang perlu dicetak miring.", "Find typos and missing italics in Indonesian documents.")}</p>
    {pick}
    <p className="upload-limit"><span className="drag-hint">{say("atau seret PDF ke sini", "or drop a PDF here")}</span>{limit}</p>
    {children}
    <section className="samples" aria-labelledby="examples">
      <div className="sample-head">
        <h2 id="examples">{say("Contoh hasil", "Sample results")}</h2>
        {openSample}
      </div>
      <SampleChoices {...config} review={review}/>
    </section>
  </div>;

  if (design === "lembar") return <div className="workbench">
    <h1>{home ? say("Pemeriksa laporan PDF", "PDF report checker") : title}</h1>
    <p className="lede">{say("Cek ejaan dan huruf miring dalam laporan berbahasa Indonesia.", "Check spelling and italics in Indonesian reports.")}</p>
    <div className="split-sheet">
      <div className="paper-drop">
        <label className="upload-area" htmlFor="paper-file">
          <DocumentIcon blue/>
          <strong className="drag-hint">{say("Seret PDF ke sini", "Drop a PDF here")}</strong>
        </label>
        <span className="upload-limit">{limit}</span>
        {pick}
        {children}
      </div>
      <div className="paper-sample">
        <div className="preview-switch" role="group" aria-label={say("Tampilan contoh", "Sample view")}>
          <button aria-pressed={!marked} onClick={() => setMarked(false)}>{say("Asli", "Original")}</button>
          <button aria-pressed={marked} onClick={() => setMarked(true)}>{say("Bertanda", "Marked")}</button>
        </div>
        <SampleText {...config} marked={marked}/>
        {openSample}
      </div>
    </div>
  </div>;

  return <div className="studio">
    <div className="studio-heading">
      <h1>{home ? <>{say("Periksa ejaan", "Check spelling")}<br/></> : say("Periksa ", "Check ")}
        <span>{home ? say("dan huruf miring.", "and italics.") : say("PDF baru.", "a new PDF.")}</span>
      </h1>
      <p className="lede">{say("Lihat saran di setiap halaman dan unduh salinan PDF bertanda.",
        "Review your Indonesian report page by page and download a highlighted PDF.")}</p>
    </div>
    <div className="studio-panel">
      <div className="studio-switch" role="group" aria-label={say("Sumber PDF", "PDF source")}>
        <button aria-pressed={!sample} onClick={() => setSample(null)}><FileUp aria-hidden="true"/>{say("Unggah PDF", "Upload PDF")}</button>
        <button aria-pressed={!!sample} onClick={() => setSample(sample ?? "spelling")}><FileText aria-hidden="true"/>{say("Contoh hasil", "Sample results")}</button>
      </div>
      <div aria-live="polite" aria-atomic="true">
        {sample ? <SampleText {...config} marked focus={sample}/> : <label className="upload-area studio-drop" htmlFor="paper-file">
          <DocumentIcon/>
          <strong className="drag-hint">{say("Seret PDF ke sini", "Drop your PDF here")}</strong>
          <span className="touch-hint">{say("Gunakan PDF dengan teks yang bisa dipilih.", "Use a PDF with selectable text.")}</span>
        </label>}
      </div>
      <div className="sample-types" role="group" aria-label={say("Coba contoh", "Try an example")}>
        <span>{say("Contoh", "Examples")}</span>
        {examples.map(([kind, text]) => <button key={kind} aria-pressed={kind === sample}
          data-kind={kind} onClick={() => setSample(kind)}><span>{text}</span></button>)}
      </div>
      {children}
      <div className="studio-foot">
        <span>{sample ? say("2 halaman", "2 pages") : limit}</span>
        {sample ? openSample : pick}
      </div>
    </div>
  </div>;
}
