import { mkdtemp, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { AddressInfo } from 'node:net';
import { afterEach, describe, expect, it } from 'vitest';
import { createDashboardServer } from '../server.js';
import { MockLlmClient } from '../../src-pipeline/index.js';
import { parseChildren } from '../../src-pipeline/decompose.js';

const EXAMPLE = "In 2016, 80% of the world's wealth was owned by 80 people; in 2026 it is owned by 8 people.";
let close: (() => void) | undefined;
afterEach(() => close?.());

async function start(options: Parameters<typeof createDashboardServer>[0] = {}) {
  const server = createDashboardServer(options);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  close = () => server.close();
  const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api/tree`;
  return async (body: object) => {
    const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    return { status: res.status, body: await res.json() };
  };
}

describe('claim tree preview', () => {
  it('shows a claim already in the repo with its recorded sub-claims and no key', async () => {
    const post = await start();
    const { status, body } = await post({ claim: EXAMPLE });
    expect(status).toBe(200);
    expect(body.tree.root.existing).toBe(true);
    expect(body.tree.root.children).toHaveLength(2);
    expect(body.tree.estimate.high).toBe(0);
  });

  it('proposes a tree for a new claim after the harm gate', async () => {
    const llm = new MockLlmClient([
      { generate: { text: '{"outcome":"accept"}' } },
      { generate: { text: '{"children":[{"text":"Water is wet.","children":[]}]}' } },
    ]);
    const post = await start({ llm });
    const { body } = await post({ claim: 'Rain makes streets wet.' });
    expect(body.tree.root.children[0].text).toBe('Water is wet.');
    expect(body.tree.assessed).toBe(0);
    expect(body.tree.estimate.high).toBeGreaterThan(0);
  });

  it('asks for a key only when the claim is new', async () => {
    const post = await start();
    expect((await post({ claim: 'Something new.' })).status).toBe(400);
  });

  it('saves a confirmed tree as a proposal, outside data/', async () => {
    const proposalsDir = await mkdtemp(join(tmpdir(), 'proposals-'));
    const post = await start({ proposalsDir });
    const { body } = await post({ claim: '../../etc: a new claim', children: [], save: true });
    expect(body.savedTo.startsWith(proposalsDir.replace(/\\/g, '/'))).toBe(true);
    expect(JSON.parse(await readFile(body.savedTo, 'utf8')).status).toBe('proposed, not assessed');
  });

  it('refuses a tree deeper than two levels', () => {
    const deep = [{ text: 'a', children: [{ text: 'b', children: [{ text: 'c', children: [] }] }] }];
    expect(parseChildren(deep).ok).toBe(false);
  });
});
