import type {
  CheckResult,
  FindingType,
  FindingsResponse,
  ProgressResponse,
  UploadResponse,
} from "../types/upload";

/** Direct browser requests keep large PDFs out of Vercel Functions. */
export class ApiError extends Error {
  status: number;
  code: string;

  constructor(message: string, status = 0, code = "http") {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

function normalizeBaseUrl(raw: string): string {
  if (!raw.trim()) return "";
  try {
    const url = new URL(raw.trim());
    if (!["https:", "http:"].includes(url.protocol) || url.username || url.password ||
        url.search || url.hash || (url.pathname !== "/" && url.pathname !== "") ||
        raw.includes("\\")) return "";
    return url.origin;
  } catch {
    return "";
  }
}

// Keep literal process.env access: Next replaces this public value at build time.
export const API_BASE_URL = normalizeBaseUrl(
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  (process.env.NODE_ENV === "development" ? "http://127.0.0.1:8002" : ""),
);
export const isApiConfigured = API_BASE_URL.length > 0;
export const MAX_UPLOAD_BYTES = 500 * 1024 * 1024;
const REQUEST_TIMEOUT = 20_000;
const UPLOAD_TIMEOUT = 15 * 60_000;

export type PublicAccess = {
  mode: "free" | "paid";
  price_idr: number;
  payment_ready: boolean;
  public_upload_enabled: boolean;
};

export function canUpload(access: PublicAccess | null): boolean {
  return access?.public_upload_enabled === true && access.mode === "free";
}

export async function fetchAccess(signal?: AbortSignal): Promise<PublicAccess> {
  const data: unknown = await request("/api/access", { signal });
  if (!isRecord(data) || !["free", "paid"].includes(String(data.mode)) ||
      !isCount(data.price_idr) || typeof data.payment_ready !== "boolean") return invalidResponse();
  // Older servers do not advertise public permission: stay closed.
  return { mode: data.mode as PublicAccess["mode"], price_idr: data.price_idr,
    payment_ready: data.payment_ready, public_upload_enabled: data.public_upload_enabled === true };
}

export function apiUrl(path: string): string {
  if (!isApiConfigured) {
    throw new ApiError("Layanan pemeriksaan belum terhubung.", 0, "configuration");
  }
  if (!path.startsWith("/") || path.startsWith("//") || /[\\\u0000-\u001f]/.test(path)) {
    throw new ApiError("Alamat permintaan tidak valid.", 0, "validation");
  }
  const url = new URL(path, API_BASE_URL);
  if (url.origin !== API_BASE_URL) {
    throw new ApiError("Alamat permintaan harus menuju layanan pemeriksaan.", 0, "validation");
  }
  return url.toString();
}

function jobPath(jobId: string): string {
  if (typeof jobId !== "string" || !jobId.trim() || jobId.length > 200 || /^\.+$/.test(jobId) ||
      /[\u0000-\u001f]/.test(jobId)) {
    throw new ApiError("Identitas pemeriksaan tidak valid.", 0, "validation");
  }
  return encodeURIComponent(jobId);
}

function invalidResponse(): never {
  throw new ApiError("Respons layanan belum lengkap. Coba periksa status lagi.", 502, "response");
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isCount(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0;
}

export type UploadProgress = { loaded: number; total: number | null };

function progressRequest(url: string, body: BodyInit | undefined, signal: AbortSignal,
  onProgress: (progress: UploadProgress) => void, download = false): Promise<Response> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) { reject(new DOMException("Request aborted", "AbortError")); return; }
    const xhr = new XMLHttpRequest();
    const cleanup = () => { signal.removeEventListener("abort", abort); xhr.upload.onprogress = null; xhr.onprogress = null; };
    const abort = () => xhr.abort();
    const report = (event: ProgressEvent) => onProgress({ loaded: event.loaded,
      total: event.lengthComputable && event.total > 0 ? event.total : null });
    if (download) xhr.onprogress = report; else xhr.upload.onprogress = report;
    xhr.onload = () => {
      cleanup();
      if (!xhr.status) { reject(new TypeError("Upload network failure")); return; }
      resolve(new Response(download ? xhr.response : xhr.responseText, { status: xhr.status,
        headers: { "Content-Type": xhr.getResponseHeader("Content-Type") || "application/json" } }));
    };
    xhr.onerror = () => { cleanup(); reject(new TypeError("Upload network failure")); };
    xhr.onabort = () => { cleanup(); reject(new DOMException("Request aborted", "AbortError")); };
    xhr.open(download ? "GET" : "POST", url);
    if (download) xhr.responseType = "blob";
    xhr.withCredentials = true;
    signal.addEventListener("abort", abort, { once: true });
    xhr.send(body as XMLHttpRequestBodyInit);
  });
}

async function request<T>(path: string, options: {
  method?: "GET" | "POST";
  body?: BodyInit;
  signal?: AbortSignal;
  timeout?: number;
  blob?: boolean;
  siteAsset?: boolean;
  onHeaders?: (headers: Headers) => void;
  onUploadProgress?: (progress: UploadProgress) => void;
  onDownloadProgress?: (progress: UploadProgress) => void;
} = {}): Promise<T> {
  const url = options.siteAsset ? path : apiUrl(path);
  const controller = new AbortController();
  const callerAbort = () => controller.abort();
  let timedOut = false;
  if (options.signal?.aborted) controller.abort();
  else options.signal?.addEventListener("abort", callerAbort, { once: true });
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, options.timeout ?? REQUEST_TIMEOUT);
  try {
    const response = options.onUploadProgress
      ? await progressRequest(url, options.body, controller.signal, options.onUploadProgress)
      : options.onDownloadProgress
      ? await progressRequest(url, undefined, controller.signal, options.onDownloadProgress, true)
      : await fetch(url, {
      method: options.method ?? "GET",
      body: options.body,
      signal: controller.signal,
      credentials: options.siteAsset ? "omit" : "include",
      mode: options.siteAsset ? "same-origin" : "cors",
      cache: "no-store",
    });
    if (!response.ok) {
      let message = "Permintaan belum berhasil. Silakan coba lagi.";
      try {
        const payload: unknown = await response.json();
        if (isRecord(payload) && typeof payload.detail === "string") message = payload.detail;
      } catch { /* HTML or empty error response: keep the readable fallback. */ }
      throw new ApiError(message, response.status);
    }
    options.onHeaders?.(response.headers);
    if (options.blob) return await response.blob() as T;
    try {
      return await response.json() as T;
    } catch {
      return invalidResponse();
    }
  } catch (failure) {
    if (options.signal?.aborted) throw new DOMException("Request aborted", "AbortError");
    if (timedOut) throw new ApiError("Layanan terlalu lama merespons. Silakan coba lagi.", 408, "timeout");
    if (failure instanceof ApiError) throw failure;
    throw new ApiError("Layanan belum dapat dihubungi. Periksa koneksi lalu coba lagi.", 0, "network");
  } finally {
    clearTimeout(timer);
    options.signal?.removeEventListener("abort", callerAbort);
  }
}

export function validatePdf(file: File): void {
  if (!file || !file.name.toLowerCase().endsWith(".pdf")) {
    throw new ApiError("Pilih file PDF untuk diperiksa.", 0, "validation");
  }
  if (file.size === 0) throw new ApiError("File kosong. Pilih PDF yang memiliki isi.", 0, "validation");
  if (file.size > MAX_UPLOAD_BYTES) throw new ApiError("Ukuran PDF melebihi 500 MiB.", 0, "validation");
}

export async function uploadFile(file: File, signal?: AbortSignal, onUploadProgress?: (progress: UploadProgress) => void): Promise<UploadResponse> {
  validatePdf(file);
  const formData = new FormData();
  formData.append("file", file);
  const data: unknown = await request("/upload", { method: "POST", body: formData, signal, timeout: UPLOAD_TIMEOUT, onUploadProgress });
  if (!isRecord(data) || typeof data.job_id !== "string" || !data.job_id ||
      typeof data.original_filename !== "string" || typeof data.message !== "string") return invalidResponse();
  if (data.status !== "success") throw new ApiError(data.message, 200, "api_error");
  return data as UploadResponse;
}

function isCheckResult(value: unknown): value is CheckResult {
  if (!isRecord(value) || !["total_pages", "total_typos", "total_words", "total_foreign_words"].every(k => isCount(value[k])) ||
      typeof value.policy_version !== "string" || typeof value.resource_version !== "string" || !isRecord(value.evaluation)) return false;
  const summary = value.evaluation;
  return ["total_units", "spelling_findings_count", "italic_findings_count", "review_count", "not_assessed_units", "annotation_count"]
    .every(k => isCount(summary[k]));
}

export async function fetchProgress(jobId: string, signal?: AbortSignal): Promise<ProgressResponse> {
  const data: unknown = await request(`/progress/${jobPath(jobId)}`, { signal });
  if (!isRecord(data) || !["queued", "processing", "completed", "error"].includes(String(data.status)) ||
      !isCount(data.progress) || data.progress > 100) return invalidResponse();
  if (data.status === "completed" && !isCheckResult(data.result)) return invalidResponse();
  return data as ProgressResponse;
}

export type FindingsOptions = {
  type?: string;
  q?: string;
  page?: number;
  pageSize?: number;
  signal?: AbortSignal;
};

export async function fetchFindings(jobId: string, options: FindingsOptions = {}): Promise<FindingsResponse> {
  const page = options.page ?? 1;
  const pageSize = options.pageSize ?? 20;
  const q = options.q?.trim() ?? "";
  if (!Number.isInteger(page) || page < 1 || !Number.isInteger(pageSize) || pageSize < 1 || pageSize > 200 || q.length > 160 ||
      (options.type && !["spelling", "missing_italic", "review"].includes(options.type))) {
    throw new ApiError("Filter atau halaman temuan tidak valid.", 0, "validation");
  }
  const query = new URLSearchParams({ page: String(page), page_size: String(pageSize) });
  if (options.type) query.set("type", options.type);
  if (q) query.set("q", q);
  const data: unknown = await request(`/findings/${jobPath(jobId)}?${query}`, { signal: options.signal });
  if (!isRecord(data) || !isCount(data.total) || !isCount(data.page) || data.page < 1 || !isCount(data.page_size) || data.page_size < 1 ||
      !Array.isArray(data.items) || typeof data.schema_version !== "string" || typeof data.policy_version !== "string" ||
      typeof data.resource_version !== "string" || !data.items.every(item => isRecord(item) && typeof item.target === "string" &&
        isCount(item.page) && item.page >= 1)) return invalidResponse();
  return data as FindingsResponse;
}

export const exampleNames = { report: "contoh-laporan.pdf", thesis: "contoh-skripsi.pdf" } as const;
export type ExampleKind = keyof typeof exampleNames;

export async function fetchExample(signal?: AbortSignal, kind: ExampleKind = "report"): Promise<File> {
  const name = exampleNames[kind];
  const blob = kind === "thesis"
    ? await request<Blob>(`/paper/${name}`, { signal, blob: true, siteAsset: true })
    : await request<Blob>("/ui/example.pdf", { signal, blob: true });
  if (await blob.slice(0, 5).text() !== "%PDF-") return invalidResponse();
  const file = new File([blob], name, { type: "application/pdf" });
  validatePdf(file);
  return file;
}

export type PagePreview = { image: Blob; transform: number[] | null };

export async function fetchPage(jobId: string, page: number, marks: FindingType | "",
  signal: AbortSignal): Promise<PagePreview> {
  if (!Number.isSafeInteger(page) || page < 1) {
    throw new ApiError("Halaman PDF tidak valid.", 0, "validation");
  }
  const query = new URLSearchParams({ render_page: String(page) });
  if (marks) query.set("marks", marks);
  let transform: number[] | null = null;
  const image = await request<Blob>(`/preview/${jobPath(jobId)}?${query}`, {
    signal, blob: true,
    onHeaders(headers) {
      const values = headers.get("X-Page-Transform")?.trim().split(/\s+/).map(Number);
      if (values?.length === 6 && values.every(Number.isFinite)) transform = values;
    },
  });
  if (!image.size || image.type !== "image/png") return invalidResponse();
  return { image, transform };
}

export async function downloadResult(jobId: string, fileName = "hasil-pemeriksaan.pdf", signal?: AbortSignal): Promise<void> {
  const blob = await request<Blob>(`/download/${jobPath(jobId)}`, { signal, blob: true });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.append(link);
  link.click();
  link.remove();
  // Let the browser start reading before releasing the object URL.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}


export async function fetchPreview(jobId: string, signal: AbortSignal,
  onDownloadProgress: (progress: UploadProgress) => void): Promise<Blob> {
  const blob = await request<Blob>(`/preview/${jobPath(jobId)}`, {
    signal, blob: true, timeout: UPLOAD_TIMEOUT, onDownloadProgress,
  });
  if (!blob.size || blob.type !== "application/pdf") invalidResponse();
  return blob;
}
