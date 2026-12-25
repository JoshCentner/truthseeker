import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { claimIdFor } from '../src-data/identity.js';
import { evaluateData, type DataResult } from '../src-data/evaluate.js';
import { MAX_DEPTH, type TreeNode } from '../src-pipeline/decompose.js';

/**
 * Rough tokens to assess one new claim through the pipeline. A GUESS, not a measurement:
 * replace with measured figures when TASKS F-14 lands.
 */
export const UNMEASURED_TOKENS_PER_CLAIM = { low: 15_000, high: 60_000 };

export interface AnnotatedNode {
  text: string;
  id: string;
  depth: number;
  existing: boolean;
  band: string | null;
  /** Existing claims with similar, not identical, wording. The person decides (FR-005). */
  similar: { text: string; id: string }[];
  /** Has recorded sub-claims below the depth shown (FR-003). */
  notExamined: boolean;
  children: AnnotatedNode[];
}

export interface AnnotatedTree {
  root: AnnotatedNode;
  total: number;
  assessed: number;
  estimate: { low: number; high: number };
}

export function loadCorpus(dir = 'data'): DataResult {
  return evaluateData(dir);
}

const words = (s: string) => new Set(s.toLowerCase().match(/[a-z0-9%]+/g) ?? []);

function similarTo(text: string, corpus: DataResult): { text: string; id: string }[] {
  const a = words(text);
  return [...corpus.results.values()]
    .map((r) => {
      const b = words(r.claim.restatement);
      const shared = [...a].filter((w) => b.has(w)).length;
      return { id: r.claim.id, text: r.claim.restatement.trim(), score: shared / (a.size + b.size - shared || 1) };
    })
    .filter((m) => m.score >= 0.5)
    .sort((x, y) => y.score - x.score)
    .slice(0, 3)
    .map(({ id, text }) => ({ id, text }));
}

/** The tree already recorded in data/ for a claim, so no model call is needed. */
export function recordedTree(text: string, corpus: DataResult): TreeNode | null {
  const walk = (id: string, depth: number): TreeNode => {
    const claim = corpus.results.get(id)!.claim;
    return {
      text: claim.restatement.trim(),
      children:
        depth >= MAX_DEPTH
          ? []
          : claim.needs.filter((n) => n.role === 'load_bearing').map((n) => walk(n.id, depth + 1)),
    };
  };
  const wanted = text.trim();
  const found = [...corpus.results.values()].find((r) => r.claim.restatement.trim() === wanted);
  return found ? walk(found.claim.id, 0) : null;
}

export function annotate(tree: TreeNode, corpus: DataResult): AnnotatedTree {
  const seen = new Map<string, boolean>();
  const visit = (node: TreeNode, depth: number): AnnotatedNode => {
    const text = node.text.trim();
    // Recorded claims keep their trailing newline in the id's hash, so match on trimmed wording.
    const match = [...corpus.results.values()].find((r) => r.claim.restatement.trim() === text);
    const id = match?.claim.id ?? claimIdFor(text);
    seen.set(id, Boolean(match));
    return {
      text,
      id,
      depth,
      existing: Boolean(match),
      band: match?.verdict.band ?? null,
      similar: match ? [] : similarTo(text, corpus),
      notExamined:
        depth === MAX_DEPTH && (match?.claim.needs.some((n) => n.role === 'load_bearing') ?? false),
      children: node.children.map((c) => visit(c, depth + 1)),
    };
  };
  const root = visit(tree, 0);
  const assessed = [...seen.values()].filter(Boolean).length;
  const fresh = seen.size - assessed;
  return {
    root,
    total: seen.size,
    assessed,
    estimate: { low: fresh * UNMEASURED_TOKENS_PER_CLAIM.low, high: fresh * UNMEASURED_TOKENS_PER_CLAIM.high },
  };
}

/**
 * Saves a confirmed tree for a pull request. It is a proposal, not a claim record: nothing in it
 * has been assessed, so it must not go in data/, where the engine would band it.
 */
export async function saveProposal(tree: AnnotatedTree, dir = 'proposals'): Promise<string> {
  const strip = (n: AnnotatedNode): unknown => ({
    text: n.text,
    id: n.id,
    existingClaim: n.existing,
    children: n.children.map(strip),
  });
  await mkdir(dir, { recursive: true });
  const file = join(dir, `${tree.root.id}.json`);
  await writeFile(file, `${JSON.stringify({ status: 'proposed, not assessed', tree: strip(tree.root) }, null, 2)}\n`);
  return file.replace(/\\/g, '/');
}
