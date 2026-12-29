import type { FindingType } from "@/types/upload";

export default function ReviewSymbol({ kind }: { kind: FindingType }) {
  return <svg className="review-symbol" width="48" height="48" viewBox="0 0 48 48" fill="none" aria-hidden="true">
    {kind === "spelling" ? <>
      <rect x="2" y="3" width="33" height="35" rx="5" fill="#ffd4cf"/>
      <path fill="#d9352c" fillRule="evenodd" d="M7 30 15.5 9h5.7l8.5 21h-5.2l-1.6-4.2h-9.2L12.1 30zm8.2-8h6.2l-3.1-8.3Z"/>
      <rect x="23" y="22" width="23" height="23" rx="5" fill="#ef4e41"/>
      <path d="m28.5 33.5 4 4 8-8.2" stroke="white" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round"/>
    </> : kind === "missing_italic" ? <>
      <path fill="#c9ddff" d="M13 3h28a4 4 0 0 1 4 5l-7.6 32a5 5 0 0 1-4.9 4H6a4 4 0 0 1-4-5L9 7a4 4 0 0 1 4-4Z"/>
      <path fill="#326bd7" d="M19 10h18l-1 4-6.2.7-5.9 17.5 6.1.8-1.2 4H10.7l1-4 6.2-.8 5.9-17.5-6.1-.7Z"/>
    </> : <>
      <rect x="3" y="3" width="31" height="39" rx="4.7" fill="#ffe2ac"/>
      <path d="M10 12h17M10 19h10M10 26h6" stroke="#c57c16" strokeWidth="3.5" strokeLinecap="round"/>
      <path d="M35 35 44 44" stroke="#b9690d" strokeWidth="5.7" strokeLinecap="round"/>
      <circle cx="30" cy="29" r="10" fill="#fffbf0" stroke="#f5a425" strokeWidth="4.8"/>
    </>}
  </svg>;
}
