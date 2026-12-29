"use client";

import { useRef } from "react";
import { X } from "lucide-react";
import { type Edition, labels } from "./design";

export function Information({ locale, design, terms = false }: Edition & { terms?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  const { say } = labels({ locale, design });
  const title = terms ? say("Ketentuan", "Terms") : say("Privasi", "Privacy");
  return <>
    <button type="button" className="text-link" onClick={() => ref.current?.showModal()}>{title}</button>
    <dialog className="paper-dialog" ref={ref} aria-label={title}>
      <div className="dialog-top">
        <h2>{title}</h2>
        <button className="icon-button" aria-label={say("Tutup", "Close")} onClick={() => ref.current?.close()}>
          <X aria-hidden="true"/>
        </button>
      </div>
      {terms ? <>
        <p>{say("Unggah hanya dokumen yang boleh Anda bagikan. Hindari data pribadi sensitif dan dokumen rahasia.",
          "Only upload documents you have permission to share. Keep sensitive or confidential information out of your file.")}</p>
        <p>{say("Pemeriksa dapat melewatkan kesalahan atau menandai kata yang sudah benar. Periksa konteksnya sebelum menyunting naskah asli.",
          "The review may miss issues or flag correct words. Check the context before editing your original document.")}</p>
        <p>{say("Simpan salinan hasil setelah selesai. Akses dapat berakhir saat sesi habis atau server dimulai ulang.",
          "Save your annotated copy when the review is complete. Access can end when your session expires or the server restarts.")}</p>
      </> : <>
        <p>{say("Saat Anda menekan “Periksa PDF”, nama dan isi berkas dikirim ke server. Admin dapat melihat nama berkas, hasil, dan log teknis.",
          "When you select “Check PDF”, your file and its name are sent to the server. Administrators can see the filename, results and technical logs.")}</p>
        <p>{say("Server menghapus berkas masukan setelah proses selesai atau gagal. Pembersihan hasil dan log layanan gratis dijadwalkan 24 jam setelah unggahan. Pemeriksaan yang masih berjalan ditunggu hingga selesai.",
          "The server deletes the input file after processing or failure. Free review results and logs are scheduled for removal 24 hours after upload. Active jobs finish first.")}</p>
        <p>{say("Riwayat gratis menyimpan ID pemeriksaan, waktu, status, jumlah halaman, dan pengenal sesi tersamarkan selama 90 hari. Admin dapat membatasi unggahan gratis dari sesi yang sama hingga 90 hari sejak pembatasan.",
          "Free review history keeps the review ID, time, status, page count and a pseudonymous session ID for 90 days. Administrators can restrict new free uploads from that session for up to 90 days.")}</p>
        <p>{say("Cookie sesi memberi akses ke hasil. Tab ini menyimpan ID pemeriksaan agar halaman dapat dimuat ulang. Jangan berbagi sesi peramban untuk dokumen pribadi.",
          "A session cookie grants access to your results. This tab stores the review ID so it can resume after a reload. Avoid using a shared browser session for private files.")}</p>
      </>}
      <a className="text-link" href="mailto:fajry.ariansyah@jry.codes">fajry.ariansyah@jry.codes</a>
    </dialog>
  </>;
}

export default function Footer(props: Edition) {
  return <footer className="site-foot">
    <span>JRY Codes</span>
    <Information {...props}/>
    <Information {...props} terms/>
  </footer>;
}
