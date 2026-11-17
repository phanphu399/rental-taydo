const VIETNAMESE_MAP: Readonly<Record<string, string>> = {
  đ: 'd',
  Đ: 'd',
};

/** Chuyển tiếng Việt có dấu thành slug ASCII (dùng cho landmark do Admin nhập). */
export function slugify(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, (char) => VIETNAMESE_MAP[char] ?? 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 200);
}
