import fs from 'node:fs';
import path from 'node:path';
import type { DataResult } from '../evaluate.js';
import { buildDataset, toJsonl } from '../export.js';
import { renderHomePage } from './app.js';
import { renderClaimPage, renderRecordsPage, renderOriginPage, DATASET_TABLES, type SiteOptions } from './pages.js';

/**
 * Renders the whole site into memory: path (relative to the site root) to file
 * contents. Kept separate from writing so tests can check every page and every
 * link without touching the filesystem.
 */
export function renderSite(data: DataResult, options: SiteOptions): Map<string, string> {
  const files = new Map<string, string>();
  files.set('index.html', renderHomePage(data, options));
  files.set('records.html', renderRecordsPage(data, options));
  for (const r of [...data.results.values()].sort((a, b) => a.claim.id.localeCompare(b.claim.id))) {
    files.set(`claims/${r.claim.id}.html`, renderClaimPage(r, data, options));
  }
  for (const origin of [...data.files.origins.values()].sort((a, b) => a.id.localeCompare(b.id))) {
    files.set(`origins/${origin.id}.html`, renderOriginPage(origin, data, options));
  }
  const dataset = buildDataset(data);
  for (const table of DATASET_TABLES) files.set(`data/${table}.jsonl`, toJsonl(dataset[table]));
  return files;
}

/** Writes the site to outDir, replacing whatever was there so no stale page survives a deleted record. */
export function writeSite(files: Map<string, string>, outDir: string): void {
  fs.rmSync(outDir, { recursive: true, force: true });
  for (const [rel, contents] of files) {
    const target = path.join(outDir, rel);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, contents, 'utf8');
  }
}
