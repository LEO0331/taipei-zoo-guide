export function escapeCsvCell(value: string | number | null | undefined): string {
  const text = String(value ?? '');
  const needsTextPrefix = typeof value === 'string' && /^[\t\r\n]|^\s*[=+\-@＝＋－＠]/u.test(text);
  return `"${needsTextPrefix ? "'" : ''}${text.replace(/"/g, '""')}"`;
}
