import { useEffect, useState, type ReactNode } from "react";
import { ArrowRight, FileText, Upload, Italic, SpellCheck } from "lucide-react";
import { apiUrl, isApiConfigured } from "@/service/uploadService";
import { labels, type Edition } from "./design";
import type { Review } from "./useReview";

type Props = Edition & {
  review: Review;
  open: () => void;
  selectText: string;
  children: ReactNode;
};

function usePublishedText(en: boolean) {
  const [copy, setCopy] = useState<Record<string, string>>({});
  useEffect(() => {
    if (!isApiConfigured) return;
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch(apiUrl("/api/content"), {
          cache: "no-store", credentials: "omit", signal: controller.signal,
        });
        if (!response.ok) return;
        const data = await response.json();
        if (data && typeof data === "object" && !controller.signal.aborted) setCopy(data);
      } catch {
        // The bundled homepage remains available offline and on older API versions.
      }
    }
    void load();
    return () => controller.abort();
  }, []);
  return (key: string, fallback = "") => {
    const text = copy[en ? key + "_en" : key];
    return typeof text === "string" && text ? text : fallback;
  };
}

export default function ReviewHome({ review, open, selectText, children, ...config }: Props) {
  const { en, say } = labels(config);
  const published = usePublishedText(en);
  const [corrected, setCorrected] = useState(false);
  const ready = review.access === "enabled";
  return <div className="review-home">
    <div className="review-intro">
      <h1>{published("title", say("Cek ejaan PDF", "Check your PDF"))}<br/>
        <span>{published("accent", say("sebelum dikirim", "before you send it"))}
          <svg viewBox="0 0 400 18" preserveAspectRatio="none" aria-hidden="true">
            <path fill="currentColor" d="M1 13Q145 -9 394 9Q406 12 393 14Q186 4 6 18Q0 18 1 13"/>
          </svg>
        </span>
      </h1>
      <p>{published("intro", say("Temukan salah ketik dan istilah yang perlu dicetak miring. Unduh salinan PDF dengan setiap temuan ditandai.",
        "Spot typos and missing italics in Indonesian reports. Download a copy with highlights right on the page."))}</p>
      {published("notice") && <p className="review-notice">{published("notice")}</p>}
      {review.access !== "paid" && <div className="review-actions">
        <button className="primary choose" disabled={!ready} onClick={open}>
          <Upload aria-hidden="true"/>{selectText}
        </button>
        <button className="try-report" disabled={!ready} onClick={() => review.choose("example")}>
          {say("Coba dengan contoh", "Try a sample PDF")}<ArrowRight aria-hidden="true"/>
        </button>
      </div>}
      <div className="review-limit">
        {review.access === "paid" && <strong>{say("Mulai ", "From ")}Rp{review.price.toLocaleString("id-ID")} per PDF · </strong>}
        {ready && say("Gratis · ", "Free · ")}{say("PDF hingga 500 MiB", "PDF up to 500 MiB")}
        {ready && <span className="drag-hint">{say(" · Bisa diseret ke sini", " · Drop a file here")}</span>}
      </div>
      {children}
    </div>
    <section className="proof" aria-label={say("Contoh penyuntingan", "Editing example")}>
      <div className="proof-bar">
        <span><FileText aria-hidden="true"/>{say("Contoh hasil", "Sample review")}</span>
        <div role="group" aria-label={say("Bandingkan teks", "Compare text")}>
          <button aria-pressed={!corrected} onClick={() => setCorrected(false)}>{say("Temuan", "Findings")}</button>
          <button aria-pressed={corrected} onClick={() => setCorrected(true)}>{say("Revisi", "Revision")}</button>
        </div>
      </div>
      <div className="proof-page" aria-live="polite">
        <div lang="id" className="excerpt">
          <h2>Metode Penelitian</h2>
          <p>Validasi data {corrected ? "dilakukan" : <mark>di lakukan</mark>} sebelum proses analisis untuk menjaga konsistensi.</p>
          <p>Pengolahan data menggunakan {corrected ? <i>software</i> : <mark className="foreign">software</mark>} yang mendukung analisis penelitian.</p>
        </div>
        <div className="proof-edits">
          <div><SpellCheck aria-hidden="true"/><strong>{say("Ejaan", "Spelling")}</strong><span lang="id"><s>di lakukan</s><ArrowRight aria-hidden="true"/>dilakukan</span></div>
          <div><Italic aria-hidden="true"/><strong>{say("Huruf miring", "Italics")}</strong><span lang="en">software<ArrowRight aria-hidden="true"/><i>software</i></span></div>
        </div>
      </div>
    </section>
  </div>;
}
