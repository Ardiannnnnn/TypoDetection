"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  API_BASE_URL, ApiError, canUpload, fetchAccess, fetchExample, fetchProgress,
  isApiConfigured, MAX_UPLOAD_BYTES, uploadFile, validatePdf,
  exampleNames, type ExampleKind, type UploadProgress,
} from "@/service/uploadService";
import type { FindingType, ProgressResponse } from "@/types/upload";
import { labels, type Edition } from "./design";
import { usePendingFile } from "./PendingFile";

type Access = "loading" | "enabled" | "closed" | "offline" | "paid";
type Failure = "expired" | "processing" | "noText" | "interrupted" | "upload" | "queue" | "denied";
type ReviewProps = Edition & { home: boolean };

function useAccess() {
  const [state, setState] = useState<Access>("loading");
  const [price, setPrice] = useState(0);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!isApiConfigured) {
      setState("offline");
      return;
    }
    let active: AbortController | undefined;
    async function refresh() {
      active?.abort();
      active = new AbortController();
      const { signal } = active;
      try {
        const access = await fetchAccess(signal);
        if (signal.aborted) return;
        setPrice(access.price_idr);
        setState(canUpload(access) ? "enabled" :
          access.mode === "paid" && access.payment_ready ? "paid" : "closed");
      } catch {
        if (!signal.aborted) setState("offline");
      }
    }
    void refresh();
    window.addEventListener("focus", refresh);
    return () => {
      active?.abort();
      window.removeEventListener("focus", refresh);
    };
  }, [attempt]);
  return { access: state, price, checkAccess() { setState("loading"); setAttempt(n => n + 1); } };
}

function persist(key: string, id: string | null) {
  try {
    if (id) sessionStorage.setItem(key, id);
    else sessionStorage.removeItem(key);
  } catch {
    // The current review can still run in private browsers without storage.
  }
}

export function useReview({ locale, design, home }: ReviewProps) {
  const { say, link } = labels({ locale, design });
  const router = useRouter();
  const { access, price, checkAccess } = useAccess();
  const [pending, setPending] = usePendingFile();
  const source = !home && pending?.design === design ? pending.file : null;
  const [fileError, setFileError] = useState("");
  const [dragging, setDragging] = useState(false);
  const [job, setJob] = useState("");
  const [initialFilter, setInitialFilter] = useState<FindingType>();
  const [progress, setProgress] = useState<ProgressResponse>();
  const [failure, setFailure] = useState<Failure>();
  const [recovering, setRecovering] = useState(false);
  const [upload, setUpload] = useState<UploadProgress>();
  const [name, setName] = useState("");
  const [restoring, setRestoring] = useState(!home && !source);
  const active = useRef<AbortController | null>(null);
  const key = "paper.review:" + design + ":" + API_BASE_URL;

  useEffect(() => {
    if (home) setPending(null);
  }, [home, setPending]);

  useEffect(() => {
    if (home || !restoring) return;
    if (!source && isApiConfigured) {
      try {
        const saved = sessionStorage.getItem(key);
        if (saved && saved.length <= 200) setJob(saved);
      } catch {
        // Start with the picker when session storage is unavailable.
      }
    }
    setRestoring(false);
  }, [home, key, restoring, source]);

  useEffect(() => {
    const preventNavigation = (event: DragEvent) => {
      if (event.dataTransfer?.types.includes("Files")) event.preventDefault();
    };
    window.addEventListener("dragover", preventNavigation);
    window.addEventListener("drop", preventNavigation);
    return () => {
      window.removeEventListener("dragover", preventNavigation);
      window.removeEventListener("drop", preventNavigation);
      active.current?.abort();
      active.current = null;
    };
  }, []);

  useEffect(() => {
    if (!job || failure || home) return;
    const controller = new AbortController();
    const { signal } = controller;
    let timer: ReturnType<typeof setTimeout>;
    let attempts = 0;
    async function poll() {
      try {
        const next = await fetchProgress(job, signal);
        if (signal.aborted) return;
        setProgress(next);
        if (next.original_filename) setName(next.original_filename);
        setRecovering(false);
        attempts = 0;
        if (next.status === "error") {
          persist(key, null);
          setFailure(next.error?.includes("OCR belum tersedia") ? "noText" : "processing");
        } else if (next.status !== "completed") {
          timer = setTimeout(poll, 900);
        }
      } catch (error) {
        if (signal.aborted) return;
        if (error instanceof ApiError && [401, 403, 404].includes(error.status)) {
          persist(key, null);
          setFailure("expired");
        } else if (++attempts < 3) {
          setRecovering(true);
          timer = setTimeout(poll, 1400 * attempts);
        } else setFailure("interrupted");
      }
    }
    void poll();
    return () => { clearTimeout(timer); controller.abort(); };
  }, [home, key, job, failure]);

  const submit = useCallback(async (file: File | ExampleKind) => {
    if (active.current || access !== "enabled") return;
    const controller = new AbortController();
    active.current = controller;
    const { signal } = controller;
    setFileError("");
    setFailure(undefined);
    setProgress(undefined);
    setJob("");
    setName(typeof file === "string" ? exampleNames[file] : file.name);
    setUpload({ loaded: 0, total: null });
    try {
      const input = typeof file === "string" ? await fetchExample(signal, file) : file;
      const result = await uploadFile(input, signal, setUpload);
      if (signal.aborted) return;
      persist(key, result.job_id);
      setName(result.original_filename);
      setInitialFilter(typeof file === "string" ? pending?.filter : undefined);
      setJob(result.job_id);
      setPending(null);
    } catch (error) {
      if (signal.aborted) return;
      const status = error instanceof ApiError ? error.status : 0;
      setFailure(status === 429 ? "queue" : [401, 403].includes(status) ? "denied"
        : [400, 413, 415, 422].includes(status) ? "processing" : "upload");
    } finally {
      if (!signal.aborted) {
        active.current = null;
        setUpload(undefined);
      }
    }
  }, [access, key, pending?.filter, setPending]);

  useEffect(() => {
    if (typeof source !== "string" || access !== "enabled" || upload || failure || job) return;
    const timeout = setTimeout(() => void submit(source), 0);
    return () => clearTimeout(timeout);
  }, [access, failure, source, submit, job, upload]);

  function reset() {
    persist(key, null);
    setPending(null);
    setInitialFilter(undefined);
    setJob("");
    setName("");
    setFileError("");
    setFailure(undefined);
    setProgress(undefined);
    setRecovering(false);
  }

  function choose(files: FileList | ExampleKind, filter?: FindingType) {
    if (access !== "enabled" || active.current) return;
    setFileError("");
    if (typeof files !== "string") {
      if (!files.length) return;
      if (files.length !== 1) {
        setFileError(say("Pilih satu PDF saja.", "Choose one PDF at a time."));
        return;
      }
      const file = files[0];
      try {
        validatePdf(file);
      } catch {
        setFileError(!file.name.toLowerCase().endsWith(".pdf")
          ? say("Format berkas harus PDF.", "Choose a PDF file.")
          : file.size > MAX_UPLOAD_BYTES ? say("Ukuran PDF melebihi 500 MiB.", "This PDF exceeds 500 MiB.")
          : say("PDF kosong. Pilih berkas lain.", "The PDF is empty. Choose another file."));
        return;
      }
    }
    setPending(typeof files === "string" ? { design, file: files, filter } : { design, file: files[0] });
    if (home) router.push(link("/upload"));
  }

  return {
    source, name, job, progress, fileError, upload, failure, recovering, restoring,
    access, price, checkAccess, reset, choose, dragging, setDragging, initialFilter,
    retry() {
      setRecovering(false);
      if (failure === "interrupted") setFailure(undefined);
      else if (source) void submit(source);
    },
    confirm() { if (source) void submit(source); },
  };
}

export type Review = ReturnType<typeof useReview>;
