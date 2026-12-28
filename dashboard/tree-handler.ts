import { randomUUID } from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { GeminiLlmClient, LlmAuthError, type LlmClient } from '../src-pipeline/index.js';
import { runHarmGate } from '../src-pipeline/harm-gate.js';
import { decomposeClaim, parseChildren } from '../src-pipeline/decompose.js';
import { appendJsonLine, runLogFile } from '../src-pipeline/storage.js';
import { ProcessLog } from '../src-process/log.js';
import { annotate, loadCorpus, recordedTree, saveProposal } from './tree.js';

export interface TreeOptions {
  llm?: LlmClient;
  dataDir?: string;
  proposalsDir?: string;
}

/**
 * POST /api/tree. { claim } proposes a tree; { claim, children } re-checks an edited one without a
 * model call; add save: true to write it to proposals/. The key is used for this request only.
 */
export async function handleTree(req: IncomingMessage, res: ServerResponse, options: TreeOptions): Promise<void> {
  const send = (status: number, body: unknown) => {
    res.writeHead(status, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(body));
  };
  // Stops another website posting to this local server with a plain form.
  if (!req.headers['content-type']?.startsWith('application/json')) return send(415, { error: 'send JSON' });

  const chunks: Buffer[] = [];
  for await (const chunk of req) chunks.push(chunk as Buffer);
  let body: { claim?: unknown; apiKey?: unknown; children?: unknown; save?: unknown };
  try {
    body = JSON.parse(Buffer.concat(chunks).toString('utf-8')) ?? {};
  } catch {
    return send(400, { error: 'request body must be valid JSON' });
  }
  const claim = typeof body.claim === 'string' ? body.claim.trim() : '';
  if (!claim) return send(400, { error: '"claim" is required' });

  const corpus = loadCorpus(options.dataDir);

  if (body.children !== undefined) {
    const parsed = parseChildren(body.children);
    if (!parsed.ok) return send(400, { error: parsed.violation });
    const tree = annotate({ text: claim, children: parsed.value }, corpus);
    const savedTo = body.save === true ? await saveProposal(tree, options.proposalsDir) : undefined;
    return send(200, { tree, savedTo });
  }

  const recorded = recordedTree(claim, corpus);
  if (recorded) return send(200, { tree: annotate(recorded, corpus), source: 'recorded' });

  const apiKey = typeof body.apiKey === 'string' ? body.apiKey : '';
  if (!options.llm && !apiKey) {
    return send(400, { error: 'This claim is not in the repo yet, so an API key is needed to break it down.' });
  }
  const runId = `tree-${randomUUID()}`;
  const log = new ProcessLog(runId, (entry) => appendJsonLine(runLogFile(runId), entry));
  try {
    const llm = log.watch(options.llm ?? new GeminiLlmClient(apiKey));
    await log.rule('start', 'Someone asked to see the parts of a claim.', claim, () => ({ claim, model: llm.modelId }), (o) => `model ${o.model}`);
    const gate = await runHarmGate(claim, llm, 'tree-preview');
    if (!gate.ok) return send(422, { error: 'The safety check could not read this claim. Try rewording it.' });
    if (gate.value.outcome === 'reject') return send(422, { error: `Out of scope: ${gate.value.rule}` });
    if (gate.value.outcome === 'needs_review') return send(422, { error: `Needs a human decision: ${gate.value.reason}` });
    const result = await decomposeClaim(claim, llm);
    if (!result.ok) return send(422, { error: 'No usable tree came back. Try rewording the claim.' });
    return send(200, { tree: annotate({ text: claim, children: result.value }, corpus), source: 'model' });
  } catch (err) {
    if (err instanceof LlmAuthError) return send(401, { error: 'The API key was refused.' });
    // Provider errors can echo request details, so only a plain message goes back.
    return send(502, { error: 'The model call failed. Check your key, quota and connection.' });
  } finally {
    await log.flush();
  }
}
