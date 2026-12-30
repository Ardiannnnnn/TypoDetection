import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ChevronDown, FileText } from "lucide-react";
import SiteHeader from "@/components/review/SiteHeader";
import ReviewSymbol from "@/components/review/ReviewSymbol";
import Footer from "@/components/review/Legal";
import { edition, labels, type PaperRoute } from "@/components/review/design";
import {
  buildBreadcrumbJsonLd, buildFaqJsonLd, buildSiteMetadata, serializeJsonLd,
} from "@/lib/site";

export async function generateMetadata(props: PaperRoute): Promise<Metadata> {
  const { locale } = await edition(props);
  return buildSiteMetadata(locale, "/guide");
}

export default async function Guide(props: PaperRoute) {
  const config = await edition(props);
  const { locale, design } = config;
  const { say, link } = labels(config);
  const title = say("Membaca hasil", "Reading your results");
  const faqs: ReadonlyArray<readonly [string, string]> = [
    [say("PDF seperti apa yang bisa diperiksa?", "Which PDFs can I check?"),
      say("Gunakan PDF berbahasa Indonesia hingga 500 MiB. Teksnya harus bisa dipilih. Buka kunci PDF sebelum mengunggahnya. Halaman berupa gambar pindaian belum bisa dibaca.",
        "Use an Indonesian PDF up to 500 MiB with selectable text. Remove any password before uploading. Scanned images cannot be read.")],
    [say("Bisa cek satu bab skripsi saja?", "Can I check a single thesis chapter?"),
      say("Bisa. Simpan bab yang akan dibahas saat bimbingan sebagai PDF dengan teks yang bisa dipilih. Unggah PDF itu, lalu gunakan tanda pada halaman untuk merevisi naskah asli.",
        "Yes. Save the chapter you plan to discuss with your supervisor as a PDF with selectable text. Upload it and use the highlights to edit your original draft.")],
    [say("Bagaimana cara memperbaiki tulisan?", "How do I make a correction?"),
      say("Pilih temuan untuk melihat kalimatnya. Cocokkan dengan halaman PDF, lalu sunting dokumen sumber. Hasil unduhan berupa salinan bertanda. Berkas asli tetap utuh.",
        "Select a finding to see the sentence. Check the PDF page and edit your source document. The download is an annotated copy. Your original file stays intact.")],
    [say("Mengapa ada kata yang terlewat?", "Why can the checker miss words?"),
      say("Kosakata dan konteks yang dikenali masih terbatas. Susunan kolom atau huruf yang sulit diekstrak juga dapat memengaruhi hasil. Tetap baca ulang bagian tanpa tanda.",
        "Vocabulary and context coverage are limited. Columns and text extraction can also affect results. Read unmarked passages as well.")],
    [say("Berapa lama hasil bisa dibuka?", "How long can I access the results?"),
      say("Buka hasil di peramban yang sama dan segera unduh salinannya. Pembersihan hasil gratis dijadwalkan 24 jam setelah unggah. Akses bisa berakhir lebih awal jika sesi habis atau server dimulai ulang.",
        "Use the same browser and download your copy promptly. Free results are scheduled for deletion 24 hours after upload. Access can end earlier if the session expires or the server restarts.")],
  ];
  const breadcrumb = buildBreadcrumbJsonLd(locale, [
    { name: "Check Your Paper", path: "" }, { name: title, path: "/guide" },
  ]);
  return <div className="paper" data-design={design} data-phase="guide">
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(buildFaqJsonLd(faqs)) }}/>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumb) }}/>
    <SiteHeader {...config} section="/guide"/>
    <main className="guide" id="main" tabIndex={-1}>
      <div className="guide-title">
        <h1>{title}</h1>
        <Link className="primary" href={link("/upload")}><FileText aria-hidden="true"/>{say("Periksa PDF", "Check PDF")}</Link>
      </div>
      <div className="guide-body">
        <section className="guide-marks" aria-label={say("Arti penanda", "What the marks mean")}>
          <div data-kind="spelling">
            <ReviewSymbol kind="spelling"/>
            <h2>{say("Ejaan", "Spelling")}</h2>
            <p>{say("Merah menandai dugaan salah tulis.", "Red highlights a possible spelling issue.")}</p>
            <div lang="id" className="guide-example"><mark>di lakukan</mark><ArrowRight aria-hidden="true"/>dilakukan</div>
          </div>
          <div data-kind="missing_italic">
            <ReviewSymbol kind="missing_italic"/>
            <h2>{say("Huruf miring", "Italics")}</h2>
            <p>{say("Biru menandai istilah yang mungkin perlu dicetak miring.", "Blue marks a term that may need italics.")}</p>
            <div lang="en" className="guide-example"><mark>software</mark><ArrowRight aria-hidden="true"/><i>software</i></div>
          </div>
          <div data-kind="review">
            <ReviewSymbol kind="review"/>
            <h2>{say("Tinjau", "Review")}</h2>
            <p>{say("Kata yang belum dikenali tetap tanpa tanda di PDF. Cek apakah kata itu nama, kode, atau istilah khusus.",
              "Unrecognized words have no PDF highlight. Check whether they are names, codes or specialist terms.")}</p>
          </div>
        </section>
        <section className="questions" aria-label={say("Pertanyaan umum", "Common questions")}>
          {faqs.map(([question, answer]) => <details key={question}>
            <summary>{question}<ChevronDown aria-hidden="true"/></summary>
            <p>{answer}</p>
          </details>)}
        </section>
      </div>
    </main>
    <Footer {...config}/>
  </div>;
}
