"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, ExternalLink, Minus, Plus, RefreshCw } from "lucide-react";
import { apiUrl, fetchPage } from "@/service/uploadService";
import type { FindingItem, FindingType } from "@/types/upload";
import { labels, type Edition } from "./design";
import { selection } from "./marks";

type Props = Edition & {
  job: string;
  total: number;
  page: number;
  filter: FindingType | "";
  selected: FindingItem | null;
  turn: (n: number) => void;
  visible: boolean;
};
type Render = { src: string; transform: number[] | null; page: number; filter: string };
const zooms = [75, 100, 125, 150, 175, 200, 250];

export default function PageViewer(props: Props) {
  const { job, total, page, filter, selected, turn, visible } = props;
  const { say } = labels(props);
  const [value, setValue] = useState(String(page));
  const [zoom, setZoom] = useState(1);
  const [render, setRender] = useState<Render>();
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);
  const firstMark = useRef<HTMLSpanElement>(null);
  const url = apiUrl("/preview/" + encodeURIComponent(job)) + "#page=" + page;
  const title = say("Halaman ", "Page ") + page + say(" dari ", " of ") + total;

  useEffect(() => setValue(String(page)), [page]);
  useEffect(() => {
    const controller = new AbortController();
    let src: string | undefined;
    setFailed(false);
    setLoaded(false);
    setRender(undefined);
    scroller.current?.scrollTo(0, 0);
    void fetchPage(job, page, filter, controller.signal).then(({ image, transform }) => {
      if (controller.signal.aborted) return;
      src = URL.createObjectURL(image);
      setRender({ src, transform, page, filter });
    }).catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => {
      controller.abort();
      if (src) URL.revokeObjectURL(src);
    };
  }, [job, page, filter, attempt]);

  useEffect(() => {
    const pane = scroller.current;
    if (!loaded || !pane) return;
    const center = () => {
      const marker = firstMark.current;
      if (!marker || !pane.clientWidth) return;
      const rect = marker.getBoundingClientRect();
      const box = pane.getBoundingClientRect();
      if (rect.top > box.top + 22 && rect.bottom < box.bottom - 22 &&
          rect.left > box.left + 12 && rect.right < box.right - 12) return;
      pane.scrollBy(rect.left - box.left + (rect.width - box.width) / 2,
        rect.top - box.top + (rect.height - box.height) / 2);
    };
    center();
    const observer = new ResizeObserver(center);
    observer.observe(pane);
    return () => observer.disconnect();
  }, [selected, visible, loaded, zoom, page]);

  const current = render?.page === page && render.filter === filter ? render : undefined;
  const marks = selection(selected, page, current?.transform);

  useEffect(() => {
    if (!visible || !selected || !marks.length || !scroller.current) return;
    const width = scroller.current.clientWidth;
    if (width && width < 650) setZoom(index => Math.max(index, width < 450 ? 5 : 3));
  }, [visible, selected, marks.length]);

  function commit() {
    const next = Math.min(total, Math.max(1, Math.trunc(Number(value)) || page));
    setValue(String(next));
    if (next !== page) turn(next);
  }

  return <section className="viewer" aria-label={say("Pratinjau PDF", "PDF preview")}>
    <div className="viewer-tools">
      <div className="tool-group">
        <button className="icon-button" disabled={page === 1} onClick={() => turn(page - 1)}
          aria-label={say("Halaman sebelumnya", "Previous page")}><ChevronLeft aria-hidden="true"/></button>
        <label className="page-picker">
          <span>{say("Hal.", "Page")}</span>
          <input type="text" inputMode="numeric" value={value} maxLength={String(total).length}
            aria-label={say("Halaman", "Page")} style={{ width: String(total).length + "ch" }}
            onChange={event => setValue(event.target.value.replace(/\D/g, ""))}
            onBlur={commit} onKeyDown={event => {
              if (event.key === "Enter") event.currentTarget.blur();
              if (event.key === "Escape") setValue(String(page));
            }}/>
        </label>
        <span className="page-total">/ {total}</span>
        <button className="icon-button" disabled={page >= total} onClick={() => turn(page + 1)}
          aria-label={say("Halaman berikutnya", "Next page")}><ChevronRight aria-hidden="true"/></button>
      </div>
      <div className="tool-group">
        <button className="icon-button" disabled={zoom === 0} onClick={() => setZoom(n => n - 1)}
          aria-label={say("Perkecil", "Zoom out")}><Minus aria-hidden="true"/></button>
        <button className="fit" disabled={zoom === 1} onClick={() => setZoom(1)}
          title={say("Pas lebar halaman", "Fit width")} aria-label={say("Pas lebar halaman", "Fit width") + ", " + zooms[zoom] + "%"}>
          {zooms[zoom]}%
        </button>
        <button className="icon-button" disabled={zoom === zooms.length - 1} onClick={() => setZoom(n => n + 1)}
          aria-label={say("Perbesar", "Zoom in")}><Plus aria-hidden="true"/></button>
        <a className="icon-button open-pdf" href={url} target="_blank" rel="noopener noreferrer"
          aria-label={say("Buka PDF di tab baru", "Open PDF in a new tab")} title={say("Buka PDF di tab baru", "Open PDF in a new tab")}>
          <ExternalLink aria-hidden="true"/>
        </a>
      </div>
    </div>
    <div className="page-scroll" ref={scroller} tabIndex={0} role="region" aria-label={title} aria-busy={!loaded && !failed}>
      {failed ? <div className="empty" role="alert">
        <p>{say("Halaman belum bisa ditampilkan.", "Could not load this page.")}</p>
        <button className="outline" onClick={() => setAttempt(n => n + 1)}>
          <RefreshCw aria-hidden="true"/>{say("Coba lagi", "Try again")}
        </button>
      </div> : <>
        {!loaded && <div className="empty" role="status">{say("Memuat halaman…", "Loading page…")}</div>}
        {current && <div className="page-image" style={{ width: zooms[zoom] + "%", visibility: loaded ? "visible" : "hidden" }}>
          <img src={current.src} width={1448} height={2048} alt={title} onLoad={() => setLoaded(true)} onError={() => setFailed(true)}/>
          {marks.map((style, n) => <span className="focus-mark" style={style}
            ref={n === 0 ? firstMark : undefined} key={n} aria-hidden="true"/>)}
        </div>}
      </>}
    </div>
  </section>;
}
