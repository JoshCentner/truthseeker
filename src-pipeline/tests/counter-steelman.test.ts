import { describe, it, expect, vi } from 'vitest';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { runCounterSteelman } from '../counter-steelman.js';
import { runOrchestration } from '../run-pipeline.js';
import { MockLlmClient } from '../llm-client.js';
import { evaluate } from '../../src/index.js';
import type { DiagnosticityOutput, GradingOutput, RetrievedOrigin } from '../types.js';

const origin = (id: string, content: string | null): RetrievedOrigin => ({
  id,
  candidate: { url: `https://example.com/${id}`, title: '', foundVia: 'test' },
  fetch: { requestedUrl: '', finalUrl: null, succeeded: content !== null, httpStatus: null, contentHash: null, fetchedAt: '' },
  content,
  registryClass: null,
});
const grade = (startingGrade: GradingOutput['startingGrade']): GradingOutput => ({ startingGrade, firedTriggers: [], interestedParty: false, partyControlledCreationAfterStakesVisible: false, sourceReliabilityGrade: 'reliable', rawModelReasoning: '' });
const mark = (markAgainstClaim: DiagnosticityOutput['markAgainstClaim']): DiagnosticityOutput => ({ markAgainstClaim, marksAgainstRivals: { 'rival-zebra': 'consistent' } });
const reply = (v: unknown) => ({ generate: { text: JSON.stringify(v) } });
const holds = reply({ bestCaseForClaim: 'The best case.', foundGenuineWeakness: false, weaknessDescription: '' });
const weak = reply({ bestCaseForClaim: 'The best case.', foundGenuineWeakness: true, weaknessDescription: 'it measured something else' });
const against = [[origin('o1', 'CONTRARY TEXT')], [grade('physical_documentary')], [mark('inconsistent')]] as const;
const run = (llm: MockLlmClient, o: readonly RetrievedOrigin[], g: readonly GradingOutput[], d: readonly DiagnosticityOutput[]) => runCounterSteelman('A CLAIM', [...o], [...g], [...d], llm);

describe('the counter-steelman (spec 006, FR-029 to FR-034)', () => {
  it('asks nothing when no evidence is against the claim, and says why', async () => {
    const llm = new MockLlmClient([]);
    const { value } = await run(llm, [origin('o1', 'text')], [grade('physical_documentary')], [mark('consistent')]);
    expect(value).toMatchObject({ status: 'untested', performed: false, testedOriginId: null });
    expect(value.reason).toContain('no evidence against');
    expect(llm.receivedPrompts).toEqual([]);
  });

  it('sees the claim and one contrary page as untrusted data, and nothing else', async () => {
    const llm = new MockLlmClient([holds]);
    await run(llm, [origin('o1', 'CONTRARY TEXT'), origin('o2', 'OTHER TEXT')], [grade('physical_documentary'), grade('testimony')], [mark('inconsistent'), mark('inconsistent')]);
    const [prompt] = llm.receivedPrompts;
    expect(prompt).toContain('A CLAIM');
    expect(prompt).toMatch(/<untrusted-web-content source-id="o1">\nCONTRARY TEXT/);
    for (const hidden of ['OTHER TEXT', 'physical_documentary', 'testimony', 'rival-zebra', 'survived']) expect(prompt).not.toContain(hidden);
  });

  it('tests the strongest line against the claim, never a stronger one for it, or one with no mark', async () => {
    const llm = new MockLlmClient([holds]);
    const { value } = await run(
      llm,
      [origin('unmarked', 'a'), origin('for', 'b'), origin('weak-against', 'c'), origin('strong-against', 'd')],
      [grade('physical_documentary'), grade('physical_documentary'), grade('testimony'), grade('contemporaneous_record')],
      [undefined as unknown as DiagnosticityOutput, mark('consistent'), mark('inconsistent'), mark('inconsistent')],
    );
    expect(value).toMatchObject({ status: 'survived', performed: true, testedOriginId: 'strong-against' });
  });

  it('reports a weakness it finds as untested, never as failed: its own argument is not evidence', async () => {
    const { value } = await run(new MockLlmClient([weak]), ...against);
    expect(value).toMatchObject({ status: 'untested', performed: true });
    expect(value.reason).toContain('it measured something else');
  });

  it('never passes the evidence when the replies are unusable, or when no case was written', async () => {
    const lazy = reply({ bestCaseForClaim: '', foundGenuineWeakness: false, weaknessDescription: '' });
    const { value, attempts } = await run(new MockLlmClient([lazy, lazy, lazy]), ...against);
    expect(value).toMatchObject({ status: 'untested', performed: false, testedOriginId: 'o1' });
    expect(attempts).toHaveLength(3);
  });
});

describe('a whole run on a claim the evidence contradicts', () => {
  const page = (counter: ReturnType<typeof reply>) => [
    reply({ outcome: 'accept' }),
    reply({ primary: 'simple_factual', confidence: 'high', isExtraordinary: false }),
    { generateWithSearch: { text: '', groundingUrls: ['https://a.example.com/one', 'https://b.example.org/two'] } },
    ...[1, 2].map(() => reply({ startingGrade: 'physical_documentary', firedTriggers: [], interestedParty: false, partyControlledCreationAfterStakesVisible: false, sourceReliabilityGrade: 'Unknown', reasoning: 'x' })),
    reply({ rivals: [{ description: 'luck', plausibilityRelativeToClaim: 'less_or_equally_plausible' }] }),
    ...[1, 2].map(() => reply({ claim: 'inconsistent', rivals: { 'rival-0': 'not_applicable' } })),
    reply({ foundGenuineWeakness: false, weaknessDescription: '' }),
    counter,
  ];
  it.each([
    ['holds up', holds, 'refuted'],
    ['shows a weakness', weak, 'doubtful'],
  ])('when the contrary evidence %s, the answer is %s', async (_, counter, band) => {
    const dir = mkdtempSync(path.join(tmpdir(), 'counter-'));
    process.env.PIPELINE_RUNS_DIR = dir;
    vi.stubGlobal('fetch', vi.fn(async () => new Response('A page about the subject, long enough to be a page.', { status: 200 })));
    try {
      const result = await runOrchestration('A public claim', new MockLlmClient(page(counter)));
      expect(result.kind).toBe('completed');
      if (result.kind === 'completed') expect(evaluate(result.ledger).band).toBe(band);
    } finally {
      delete process.env.PIPELINE_RUNS_DIR;
      rmSync(dir, { recursive: true, force: true });
      vi.unstubAllGlobals();
    }
  });
});
