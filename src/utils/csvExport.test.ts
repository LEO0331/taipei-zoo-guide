import { describe, expect, it } from 'vitest';
import { escapeCsvCell } from './csvExport';

describe('escapeCsvCell', () => {
  it.each(['=', '+', '-', '@', '＝', '＋', '－', '＠', '\t', '\r', '\n', '  ='])('forces a spreadsheet-sensitive %j prefix to text', (prefix) => {
    expect(escapeCsvCell(`${prefix}text`)).toBe(`"'${prefix}text"`);
  });

  it('preserves ordinary text, numbers, and empty cells while escaping quotes', () => {
    expect(escapeCsvCell('新店溪, "Taipei"')).toBe('"新店溪, ""Taipei"""');
    expect(escapeCsvCell(-121.582123)).toBe('"-121.582123"');
    expect(escapeCsvCell(null)).toBe('""');
  });
});
