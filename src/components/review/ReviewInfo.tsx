"use client";

import { useRef } from "react";
import { CircleAlert, Info, X } from "lucide-react";
import type { CheckResult } from "@/types/upload";
import { labels, type Edition } from "./design";

export default function ReviewInfo({ name, result, ...config }: Edition & { result: CheckResult; name: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  const { say } = labels(config);
  const number = new Intl.NumberFormat(config.locale);
  const title = say("Detail pemeriksaan", "Review details");
  const unreadable = result.coverage?.unreadable_pages || 0;
  return <>
    <button className="icon-button review-info" aria-label={title} title={title} onClick={() => ref.current?.showModal()}>
      {unreadable ? <CircleAlert aria-hidden="true"/> : <Info aria-hidden="true"/>}
    </button>
    <dialog className="paper-dialog" ref={ref} aria-label={title}>
      <div className="dialog-top">
        <h2>{title}</h2>
        <button className="icon-button" onClick={() => ref.current?.close()} aria-label={say("Tutup", "Close")}><X aria-hidden="true"/></button>
      </div>
      <p className="doc-name" dir="auto">{name}</p>
      <dl>
        <div><dt>{say("Halaman", "Pages")}</dt><dd>{number.format(result.total_pages)}</dd></div>
        <div><dt>{say("Kata", "Words")}</dt><dd>{number.format(result.total_words)}</dd></div>
        <div><dt>{say("Tanda pada PDF", "PDF highlights")}</dt><dd>{number.format(result.evaluation.annotation_count)}</dd></div>
        <div><dt>{say("Halaman tanpa teks", "Pages without text")}</dt><dd>{number.format(unreadable)}</dd></div>
        <div><dt>{say("Versi aturan", "Rules")}</dt><dd>{result.policy_version}</dd></div>
        <div><dt>{say("Sumber", "Resources")}</dt><dd>{result.resource_version}</dd></div>
      </dl>
      <p>{say("Periksa setiap saran sebelum menyunting naskah asli. Simpan salinan PDF selagi sesi masih aktif.",
        "Review each suggestion before editing your source document. Save the annotated PDF before the session expires.")}</p>
      {!!result.warnings?.length && <details>
        <summary>{say("Catatan pemeriksa", "Review notes in Indonesian")}</summary>
        <ul lang="id">{result.warnings.map((item, i) => <li key={i}>{item}</li>)}</ul>
      </details>}
    </dialog>
  </>;
}
