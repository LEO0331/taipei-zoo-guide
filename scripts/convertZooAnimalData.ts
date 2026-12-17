import { mkdir, readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { parseCsv, decodeCsvBuffer } from '../src/utils/sourceCsv';
import { atomicWrite, conversionTime, sha256 } from './sourceAdmission';
import { buildZooAnimalSummary, normalizeAnimalRow } from '../src/utils/zooData';
import { mergeAnimalEnglishSupplement } from '../src/utils/zooSourceSupplement';
import type { ZooAnimal } from '../src/models';

const INPUT_DIR = path.resolve('data/raw/zoo-animals');
const OUTPUT_DIR = path.resolve(process.env.ZOO_OUTPUT_DIR ?? 'public/data');

async function readRows(): Promise<{ rows: Record<string, unknown>[]; supplementRows: Record<string, unknown>[] }> {
  const files: string[] = (await readdir(INPUT_DIR)).sort();
  const indexText = await readFile(path.join(INPUT_DIR, 'resource-index.json'), 'utf8').catch(() => undefined);
  const index = indexText ? JSON.parse(indexText) as {pages?: Array<{file:string;sha256?:string}>} : undefined;
  const indexedJsonFiles = (index?.pages ?? []).map(page=>{if(!/^page-\d+\.json$/.test(page.file))throw Error('Invalid source index path');return page.file;});
  const supplementFile = 'english-supplement.csv';
  const selectedFiles = (indexedJsonFiles.length
    ? [...new Set([...indexedJsonFiles, ...files.filter((file) => file.endsWith('.csv'))])]
    : files).filter((file) => file !== supplementFile);
  const rows: Record<string, unknown>[] = [];
  for (const file of selectedFiles) {
    if (file === 'resource-index.json') continue;
    const fullPath = path.join(INPUT_DIR, file);
    const bytes = await readFile(fullPath);
    const expected = index?.pages?.find(page=>page.file===file)?.sha256;
    if(expected&&sha256(bytes)!==expected)throw Error('Source page hash mismatch');
    const text = file.endsWith('.csv')?decodeCsvBuffer(bytes).text:bytes.toString('utf8');
    if (file.endsWith('.csv')) {
      rows.push(...parseCsv(text));
      continue;
    }
    if (!file.endsWith('.json')) continue;
    const payload = JSON.parse(text) as { result?: { results?: Record<string, unknown>[] } } | Record<string, unknown>[];
    if (Array.isArray(payload)) {
      rows.push(...payload);
    } else {
      if(!Array.isArray(payload.result?.results))throw Error('Invalid retained source page');
      rows.push(...payload.result.results);
    }
  }
  const supplementRows = files.includes(supplementFile)
    ? parseCsv(await readFile(path.join(INPUT_DIR, supplementFile), 'utf8'))
    : [];
  if(!rows.length)throw Error('No animal source records');
  return { rows, supplementRows };
}

async function main() {
  await mkdir(OUTPUT_DIR, { recursive: true });
  const { rows, supplementRows } = await readRows();
  const supplemented = mergeAnimalEnglishSupplement(rows, supplementRows);
  const animals: ZooAnimal[] = supplemented.rows.map((row, index) => normalizeAnimalRow(row, index));
  const summary = buildZooAnimalSummary(animals);
  const report = {
    generatedAt: conversionTime().toISOString(),
    sourceRows: rows.length,
    generatedAnimals: animals.length,
    englishSupplement: supplemented.report,
    coordinateStatus: {
      valid: animals.filter((animal) => animal.coordinateStatus === 'valid').length,
      missing: animals.filter((animal) => animal.coordinateStatus === 'missing').length,
      outlier: animals.filter((animal) => animal.coordinateStatus === 'outlier').length,
    },
    media: {
      photoRecords: summary.withPhotoUrlCount,
      audioRecords: summary.withAudioUrlCount,
      videoRecords: summary.withVideoUrlCount,
    },
  };

  await atomicWrite(path.join(OUTPUT_DIR, 'zoo-animals.json'), `${JSON.stringify(animals, null, 2)}\n`);
  await atomicWrite(path.join(OUTPUT_DIR, 'zoo-animal-summary.json'), `${JSON.stringify(summary, null, 2)}\n`);
  await atomicWrite(path.join(OUTPUT_DIR, 'conversion-report.json'), `${JSON.stringify(report, null, 2)}\n`);
  console.log(`Converted ${animals.length} animal records into ${OUTPUT_DIR}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
