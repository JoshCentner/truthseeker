import { ENGINE_VERSION, SCHEMA_VERSION } from '../src/index.js';
import type { DataResult } from './evaluate.js';
import { READER_VERSION } from './evaluate.js';
import { TEMPLATE_VERSION } from './files.js';

/**
 * The dataset: the same records as the Markdown files, flattened into five
 * tables so anyone can load them into a spreadsheet, SQLite or a hosted
 * database without parsing Markdown (docs/data-format.md, ADR 0001).
 *
 * The Markdown files stay the source of truth. These rows are rebuilt from them
 * on every build and never edited, so a database built from them is an index of
 * the repository, not a second copy that could drift from it.
 *
 * Rows are sorted and keys are written in a fixed order, so the same files
 * always produce byte-identical tables and a diff of the dataset is readable.
 */

export interface Dataset {
  claims: object[];
  origins: object[];
  citations: object[];
  edges: object[];
  verdicts: object[];
}

export function buildDataset(data: DataResult): Dataset {
  const results = [...data.results.values()].sort((a, b) => a.claim.id.localeCompare(b.claim.id));
  const stamp = { templateVersion: TEMPLATE_VERSION, readerVersion: READER_VERSION, engineVersion: ENGINE_VERSION, schemaVersion: SCHEMA_VERSION };

  const claims = results.map(({ claim }) => ({
    id: claim.id,
    restatement: claim.restatement,
    type: claim.type,
    aggregated: claim.aggregated,
    classificationConfidence: claim.confidence,
    alternativeType: claim.alternativeType,
    protocolClean: claim.protocolClean,
    provenance: claim.provenance,
    falsifiable: claim.evaluated?.falsifiable ?? null,
    extraordinary: claim.evaluated?.extraordinary ?? null,
    adversarialStatus: claim.evaluated?.adversarialStatus ?? null,
    counterAdversarialStatus: claim.evaluated?.counterAdversarialStatus ?? null,
    silenceFinding: claim.evaluated?.silenceFinding ?? null,
    steelmanPerformed: claim.evaluated?.steelmanPerformed ?? null,
    steelmanRevisedAssessment: claim.evaluated?.steelmanRevisedAssessment ?? null,
    extraordinaryClusterSurvived: claim.evaluated?.extraordinaryClusterSurvived ?? null,
    treeFields: claim.treeFields,
    point: claim.point,
    quantity: claim.quantity ? { name: claim.quantity.name, unit: claim.quantity.unit, claimedValue: claim.quantity.claimed } : null,
    rivals: claim.evaluated?.rivals ?? [],
    plain: claim.plain,
    framing: claim.framing,
    sourceFile: `data/claims/${claim.id}.md`,
  }));

  const origins = [...data.files.origins.values()]
    .sort((a, b) => a.id.localeCompare(b.id))
    .map((o) => ({
      id: o.id,
      url: o.url,
      retrieved: o.retrieved,
      retrievalStatus: o.retrievalStatus,
      opened: o.opened,
      readFrom: o.readFrom,
      by: o.by,
      status: o.status,
      correctedFormOf: o.correctedFormOf,
      startingGrade: o.startingGrade,
      reliability: o.reliability,
      channels: o.channels,
      downgrades: o.downgrades,
      upgrades: o.upgrades,
      plain: o.plain,
      sourceFile: `data/origins/${o.id}.md`,
    }));

  const citations = results.flatMap(({ claim }) =>
    (claim.evaluated?.lines ?? [])
      .map((line) => {
        const row = claim.evaluated!.matrix.find((m) => m.originId === line.originId)!;
        const value = claim.quantity?.values.find((v) => v.originId === line.originId) ?? null;
        return {
          claimId: claim.id,
          originId: line.originId,
          interestedParty: line.interestedParty,
          createdByPartyAfterStakesVisible: line.createdByPartyAfterStakesVisible,
          d3Mechanism: line.d3Mechanism,
          claimMark: row.claim,
          rivalMarks: row.rivals,
          value: value ? { low: value.low, high: value.high, how: value.how } : null,
        };
      })
      .sort((a, b) => a.originId.localeCompare(b.originId)),
  );

  const edges = results.flatMap(({ claim }) => [
    ...claim.needs.map((n) => ({ from: claim.id, to: n.id, role: n.role as string })).sort((a, b) => a.to.localeCompare(b.to)),
    // Not a dependency: the point never feeds the claim's band (ADR 0002).
    ...(claim.point ? [{ from: claim.id, to: claim.point, role: 'point' }] : []),
  ]);

  const verdicts = results.map((r) => ({
    claimId: r.claim.id,
    band: r.verdict.band,
    qualifier: r.verdict.qualifier,
    tree: r.verdict.tree,
    conditionsMet: r.verdict.conditionsMet,
    cappingConditions: r.verdict.cappingConditions,
    dependenceMap: r.verdict.dependenceMap,
    refusalReason: r.verdict.refusalReason,
    supported: r.supported
      ? {
          low: r.supported.low,
          high: r.supported.high,
          unit: r.supported.unit,
          clusterCount: r.supported.clusterCount,
          countedOrigins: r.supported.counted.map((c) => c.originId),
          excludedOrigins: r.supported.excluded.map((c) => c.originId),
        }
      : null,
    inputHash: r.inputHash,
    ...stamp,
  }));

  return { claims, origins, citations, edges, verdicts };
}

export function toJsonl(rows: object[]): string {
  return rows.map((r) => JSON.stringify(r)).join('\n') + (rows.length ? '\n' : '');
}
