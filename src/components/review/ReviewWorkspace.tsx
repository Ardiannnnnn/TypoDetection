"use client";

import { useEffect, useRef, type RefObject } from "react";
import { FileCheck2, FileText, RefreshCw, X } from "lucide-react";
import { fileSize, labels, type Edition } from "./design";
import { useReview, type Review } from "./useReview";
import SiteHeader from "./SiteHeader";
import Footer from "./Legal";
import PaperPicker from "./PaperPicker";
import Reader from "./Reader";
import { API_BASE_URL } from "@/service/uploadService";

type WorkspaceProps = Edition & { home?: boolean };
type Step = WorkspaceProps & { review: Review };
type Selection = Step & { input: RefObject<HTMLInputElement | null> };

function AccessNote({ review, ...config }: Step) {
  const { say } = labels(config);
  const { access } = review;
  if (access === "paid") return <div className="access-note">
    <a className="primary" href={API_BASE_URL + "/ui/"}>
      {say("Pilih PDF dan gunakan promo", "Choose PDF and apply a promo")}
    </a>
  </div>;
  if (access !== "closed" && access !== "offline") return null;
  return <div className="access-note" role="status">
    <p>{access === "closed" ? say("Unggahan gratis sedang ditutup.", "Free uploads are currently closed.")
      : say("Layanan belum bisa dihubungi.", "The service is unavailable.")}</p>
    <button className="outline" onClick={review.checkAccess}><RefreshCw aria-hidden="true"/>{say("Coba lagi","Try again")}</button>
  </div>;
}

function Confirm({ input, review, ...config }: Selection) {
  const { say } = labels(config);
  const file = review.source;
  if (!file || file === "example") return null;
  return <div className="step-body">
    <h1>{say("Periksa dokumen ini?", "Check this document?")}</h1>
    <div className="file-line">
      <span className="file-glyph"><FileText aria-hidden="true"/></span>
      <div><strong dir="auto">{file.name}</strong><span>{fileSize(file.size, config.locale)}</span></div>
      <button className="icon-button" aria-label={say("Lepas PDF", "Remove PDF")} onClick={review.reset}><X aria-hidden="true"/></button>
    </div>
    {review.access === "enabled" && <p className="disclosure">
      {say("PDF akan dikirim ke server untuk diperiksa gratis. Hindari dokumen rahasia atau data sensitif.",
        "The server will check your PDF for free. Avoid sensitive or confidential documents.")}
    </p>}
    {review.fileError && <p role="alert" className="form-error">{review.fileError}</p>}
    <AccessNote {...config} review={review}/>
    <div className="pick-actions">
      <button className="primary send" disabled={review.access !== "enabled" || !!review.fileError} onClick={review.confirm}>
        <FileCheck2 aria-hidden="true"/>{say("Periksa PDF", "Check PDF")}
      </button>
      <button className="text-link" onClick={() => input.current?.click()} disabled={review.access !== "enabled"}>
        {say("Ganti berkas", "Change file")}
      </button>
    </div>
  </div>;
}

function Working({ review, ...config }: Step) {
  const { say } = labels(config);
  const { progress, upload, recovering, name } = review;
  const queued = progress?.status === "queued";
  const total = progress?.total_pages || 0;
  const value = upload ? (upload.total ? Math.floor(100 * upload.loaded / upload.total) : undefined)
    : queued ? undefined : progress?.progress;
  const title = upload ? (value === 100 ? say("Menunggu server", "Waiting for the server") : say("Mengirim PDF", "Uploading PDF"))
    : queued ? say("Dalam antrean", "In the queue")
    : progress ? say("Memeriksa laporan", "Checking your report") : say("Menyiapkan PDF", "Preparing PDF");
  const closed = !upload && !review.job && review.source === "example" && ["offline","closed"].includes(review.access);
  return <div className="step-body">
    <h1 aria-live="polite">{closed ? say("Contoh belum tersedia", "Sample unavailable") : title}</h1>
    {closed ? <>
      <AccessNote review={review} {...config}/>
      <button className="text-link" onClick={review.reset}>{say("Kembali", "Go back")}</button>
    </> : <>
      <p className="processing-file" dir="auto">{name}</p>
      <progress max={100} value={value} aria-label={title}/>
      <div className="progress-info">
        <span>{queued && progress?.queue_position
          ? say("Nomor antrean ", "Queue position ") + progress.queue_position
          : total && progress?.current_page ? say("Halaman ", "Page ") + progress.current_page + say(" dari ", " of ") + total
          : upload && upload.loaded > 0 ? fileSize(upload.loaded, config.locale) : ""}</span>
        {value !== undefined && <strong>{value}%</strong>}
      </div>
      {recovering && <p role="status">{say("Menyambungkan kembali…", "Reconnecting…")}</p>}
    </>}
  </div>;
}

function Problem({ review, ...config }: Step) {
  const { say } = labels(config);
  const { failure, access } = review;
  if (!failure) return null;
  const [title, explanation] = {
    queue: [say("Antrean penuh", "The queue is full"), say("Tunggu sebentar sebelum mencoba lagi.", "Wait a moment before trying again.")],
    processing: [say("PDF tidak terbaca", "Cannot read this PDF"), say("Pastikan berkas bisa dibuka tanpa kata sandi dan teksnya bisa dipilih.", "Check that your PDF opens without a password and contains selectable text.")],
    noText: [say("Teks tidak ditemukan", "No text found"), say("Ekspor ulang PDF dari dokumen asli agar teksnya bisa dipilih. Gambar pindaian belum bisa diperiksa.", "Export the source document as a PDF with selectable text. Scanned images cannot be checked.")],
    expired: [say("Hasil tidak tersedia", "Results unavailable"), say("Sesi mungkin sudah berakhir. Mulai lagi dengan memilih PDF.", "Your session may have ended. Choose a PDF to start again.")],
    denied: [say("Unggahan ditolak", "Upload declined"), say("Layanan belum mengizinkan unggahan dari sesi ini.", "This session does not have upload access.")],
    interrupted: [say("Koneksi terputus", "Connection lost"), say("Pemeriksaan mungkin masih berjalan. Cek status tanpa mengirim ulang PDF.", "The review may still be running. Check the status without uploading again.")],
    upload: [say("Unggahan belum dikonfirmasi", "Upload not confirmed"), say("Periksa koneksi Anda. Server mungkin sudah menerima berkas.", "Check your connection. The server may have received the file.")],
  }[failure];
  const retry = failure === "interrupted" || (["queue", "upload"].includes(failure) && access === "enabled");
  return <div className="step-body">
    <h1>{title}</h1>
    <p className="disclosure" role="alert">{explanation}</p>
    <div className="pick-actions">
      {retry && <button className="primary" onClick={review.retry}><RefreshCw aria-hidden="true"/>
        {failure === "interrupted" ? say("Cek status", "Check status") : say("Kirim ulang", "Resend")}
      </button>}
      <button className={retry ? "text-link" : "primary"} onClick={review.reset}>
        {say("Pilih PDF lain", "Choose another PDF")}
      </button>
    </div>
  </div>;
}

export default function ReviewWorkspace({ home = false, ...config }: WorkspaceProps) {
  const review = useReview({ ...config, home });
  const { design } = config;
  const { say } = labels(config);
  const input = useRef<HTMLInputElement>(null);
  const main = useRef<HTMLElement>(null);
  const result = review.progress?.result;
  const phase = review.failure ? "error" : result ? "results"
    : review.restoring || review.upload || review.job || review.source === "example" ? "busy"
    : review.source ? "selected" : home ? "home" : "picker";
  const canDrop = ["home", "picker", "selected"].includes(phase) && review.access === "enabled";
  const step = { ...config, home, review, input };
  useEffect(() => {
    if (!home) main.current?.focus({ preventScroll: true });
  }, [home, phase]);
  return <div className="paper" data-design={design} data-phase={phase}
    data-drag={canDrop && review.dragging || undefined}
    onDragOver={event => {
      if (!canDrop || !event.dataTransfer.types.includes("Files")) return;
      event.preventDefault();
      review.setDragging(true);
    }}
    onDragLeave={event => {
      if (!event.currentTarget.contains(event.relatedTarget as Node | null)) review.setDragging(false);
    }}
    onDrop={event => {
      event.preventDefault();
      review.setDragging(false);
      if (canDrop) review.choose(event.dataTransfer.files);
    }}>
    <SiteHeader {...config} section={home ? "" : "/upload"} locked={phase === "busy" || phase === "selected"}
      reading={phase === "results"} reset={review.reset}/>
    {phase === "results" && result ?
      <main id="main" className="results" tabIndex={-1} ref={main}>
        <Reader {...config} job={review.job} name={review.name} result={result} initialFilter={review.initialFilter}/>
      </main> :
      <>
        <main id="main" className="desk" tabIndex={-1} ref={main}>
          <input type="file" id="paper-file" accept=".pdf,application/pdf" hidden ref={input} aria-label={say("Pilih PDF", "Choose PDF")}
            disabled={!canDrop} onChange={event => {
              if (event.target.files) review.choose(event.target.files);
              event.target.value = "";
            }}/>
          {phase === "error" ? <Problem {...step}/> : phase === "busy" ? <Working {...step}/>
            : phase === "selected" ? <Confirm {...step}/> :
              <PaperPicker {...config} home={home} open={() => input.current?.click()} review={review}>
                {review.fileError && <p className="form-error" role="alert">{review.fileError}</p>}
                <AccessNote {...config} review={review}/>
              </PaperPicker>}
        </main>
        <Footer {...config}/>
        {canDrop && review.dragging && <div className="drop-overlay">{say("Lepaskan PDF di sini", "Drop your PDF here")}</div>}
      </>}
  </div>;
}
