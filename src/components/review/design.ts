export const designs = ["ruang", "lembar", "sunting"] as const;
export const defaultDesign = designs[0];
export type Design = typeof designs[number];

export type PaperRoute = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ gaya?: string | string[] }>;
};
export type Edition = { locale: string; design: Design };

export async function edition({ params, searchParams }: PaperRoute): Promise<Edition> {
  const [{ locale }, { gaya }] = await Promise.all([params, searchParams]);
  return { locale, design: designs.find(value => value === gaya) ?? defaultDesign };
}

export function labels({ locale, design }: Edition) {
  const en = locale === "en";
  const say = (id: string, english: string) => en ? english : id;
  const link = (section = "", lang = locale) => `/${lang}${section}?gaya=${design}`;
  return { en, say, link };
}

export function fileSize(bytes: number, locale: string) {
  const unit = bytes < 1024 ? "B" : bytes < 1024 ** 2 ? "KiB" : "MiB";
  const value = bytes / (unit === "B" ? 1 : unit === "KiB" ? 1024 : 1024 ** 2);
  return new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(value) + " " + unit;
}
