import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { decodeCsvBuffer, parseCsv } from '../src/utils/sourceCsv';
import { atomicWrite, conversionTime, sha256 } from './sourceAdmission';

export type CsvSource = {
  file: string;
  fileSize: number;
  encoding: string;
  rows: number;
  sha256: string;
};

export async function readCsvDirectory(inputDir: string, options: { excludeFiles?: string[] } = {}): Promise<{
  rows: Record<string, string>[];
  sources: CsvSource[];
}> {
  const excluded = new Set(options.excludeFiles ?? []);
  const files = (await readdir(inputDir)).filter((file) => file.toLocaleLowerCase().endsWith('.csv') && !excluded.has(file)).sort();
  if(!files.length)throw Error('Missing retained CSV sources: '+inputDir);
  const rows: Record<string, string>[] = [];
  const sources: CsvSource[] = [];
  for (const file of files) {
    const bytes = await readFile(path.join(inputDir, file));
    const decoded = decodeCsvBuffer(bytes);
    const fileRows = parseCsv(decoded.text);
    rows.push(...fileRows);
    sources.push({ file, fileSize: bytes.byteLength, encoding: decoded.encoding, rows: fileRows.length,sha256:sha256(bytes) });
  }
  if(!rows.length)throw Error('Empty retained CSV sources: '+inputDir);
  return { rows, sources };
}

export async function readJson<T>(file: string, _fallback: T): Promise<T> {
  return JSON.parse(await readFile(file, 'utf8')) as T;
}

export async function writeJson(file: string, value: unknown) {
  await atomicWrite(file, `${JSON.stringify(value, null, 2)}\n`);
}

export async function mergeConversionReport(outputDir: string, key: string, value: unknown) {
  const reportPath = path.join(outputDir, 'conversion-report.json');
  const report = await readJson<Record<string, unknown>>(reportPath, {});
  await writeJson(reportPath, { ...report, generatedAt: conversionTime().toISOString(), [key]: value });
}

