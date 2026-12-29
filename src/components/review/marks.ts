import type { FindingItem } from "@/types/upload";

type Line = { x: number; y: number; right: number; bottom: number };

// Merge neighboring glyphs before transforming all four corners of each line.
export function selection(item: FindingItem | null, page: number, transform?: number[] | null) {
  if (!transform || !Array.isArray(item?.fragments)) return [];
  const lines: Line[] = [];
  for (const fragment of item.fragments) {
    const box = fragment?.bbox;
    if (fragment?.page !== page || !Array.isArray(box) || box.length !== 4 || !box.every(Number.isFinite)) continue;
    const [x, y, right, bottom] = box;
    const last = lines.at(-1);
    if (last && Math.abs(last.y - y) < 2 && x >= last.x && x - last.right < 10) {
      last.right = Math.max(last.right, right);
      last.bottom = Math.max(last.bottom, bottom);
    } else {
      lines.push({ x, y, right, bottom });
    }
  }
  const [a, b, c, d, e, f] = transform;
  return lines.map(({ x, y, right, bottom }) => {
    const xs = [a * x, a * right];
    const ys = [d * y, d * bottom];
    const shearX = [c * y, c * bottom];
    const shearY = [b * x, b * right];
    const px = Math.min(...xs) + Math.min(...shearX) + e;
    const py = Math.min(...ys) + Math.min(...shearY) + f;
    const x2 = Math.max(...xs) + Math.max(...shearX) + e;
    const y2 = Math.max(...ys) + Math.max(...shearY) + f;
    return { left: px * 100 + "%", top: py * 100 + "%", width: (x2 - px) * 100 + "%", height: (y2 - py) * 100 + "%" };
  });
}
