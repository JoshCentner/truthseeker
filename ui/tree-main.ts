import type { AnnotatedNode, AnnotatedTree } from '../dashboard/tree.js';

const byId = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const claimInput = byId<HTMLTextAreaElement>('claim-input');
const keyInput = byId<HTMLInputElement>('key-input');
const view = byId<HTMLDivElement>('tree-view');
const actions = byId<HTMLDivElement>('tree-actions');
const status = byId<HTMLParagraphElement>('tree-status');

const EXAMPLE = 'In 2016, 80% of the world\'s wealth was owned by 80 people; in 2026 it is owned by 8 people.';
const MAX_DEPTH = 2;

interface Edit {
  text: string;
  children: Edit[];
}

let current: AnnotatedTree | null = null;

function el<K extends keyof HTMLElementTagNameMap>(tag: K, text = '', className = ''): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  node.textContent = text;
  if (className) node.className = className;
  return node;
}

/** Reads the (possibly edited) tree back off the page. */
function read(item: HTMLLIElement): Edit {
  return {
    text: item.querySelector<HTMLTextAreaElement>(':scope > .node > textarea')!.value,
    children: Array.from(item.querySelectorAll<HTMLLIElement>(':scope > ul > li'), read),
  };
}

function button(label: string, onClick: () => void): HTMLButtonElement {
  const b = el('button', label);
  b.type = 'button';
  b.addEventListener('click', onClick);
  return b;
}

function renderNode(node: AnnotatedNode): HTMLLIElement {
  const item = el('li');
  const box = el('div', '', `node ${node.existing ? 'existing' : 'new'}`);
  const text = el('textarea');
  text.value = node.text;
  text.readOnly = node.depth === 0;
  text.setAttribute('aria-label', node.depth === 0 ? 'Claim' : `Sub-claim at depth ${node.depth}`);
  const meta = node.existing
    ? `Depth ${node.depth}. Already assessed: ${node.band}. ${node.id}`
    : `Depth ${node.depth}. New, not assessed.`;
  box.append(text, el('p', meta, 'node-meta'));
  if (node.notExamined) box.append(el('p', 'Has deeper sub-claims that are not examined here.', 'node-meta'));
  for (const match of node.similar) box.append(el('p', `Similar existing claim: ${match.text}`, 'node-meta'));
  const children = el('ul');
  children.append(...node.children.map(renderNode));
  if (node.depth < MAX_DEPTH) {
    box.append(
      button('Add sub-claim', () => {
        children.append(
          renderNode({ text: '', id: '', depth: node.depth + 1, existing: false, band: null, similar: [], notExamined: false, children: [] }),
        );
      }),
    );
  }
  if (node.depth > 0) box.append(button('Remove', () => item.remove()));
  item.append(box, children);
  return item;
}

function show(tree: AnnotatedTree, message: string): void {
  current = tree;
  const list = el('ul');
  list.append(renderNode(tree.root));
  view.replaceChildren(list);
  actions.hidden = false;
  const cost =
    tree.estimate.high === 0
      ? 'Nothing new to assess.'
      : `Rough guess for the new ones: ${tree.estimate.low.toLocaleString()} to ${tree.estimate.high.toLocaleString()} tokens (not yet measured).`;
  status.textContent = `${message} ${tree.assessed} of ${tree.total} claims already assessed. ${cost}`;
}

async function post(body: object): Promise<{ tree: AnnotatedTree; savedTo?: string } | null> {
  status.textContent = 'Working...';
  try {
    const response = await fetch('/api/tree', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const data = await response.json();
    if (!response.ok) {
      status.textContent = data.error ?? `The server answered ${response.status}.`;
      return null;
    }
    return data;
  } catch {
    status.textContent = 'Could not reach the local server. Start it with npm start.';
    return null;
  }
}

async function propose(): Promise<void> {
  actions.hidden = true;
  view.replaceChildren();
  // Keeps the progress line in view on a phone.
  status.scrollIntoView({ block: 'nearest' });
  const data = await post({ claim: claimInput.value, apiKey: keyInput.value });
  if (data) show(data.tree, 'Check the breakdown.');
}

async function recheck(save: boolean): Promise<void> {
  const root = view.querySelector<HTMLLIElement>('li');
  if (!root || !current) return;
  const edited = read(root);
  const data = await post({ claim: edited.text, children: edited.children, save });
  if (!data) return;
  show(
    data.tree,
    data.savedTo ? `Saved to ${data.savedTo}. Commit it and open a pull request to share it.` : 'Updated.',
  );
}

byId<HTMLFormElement>('tree-form').addEventListener('submit', (event) => {
  event.preventDefault();
  void propose();
});
byId('example').addEventListener('click', () => {
  claimInput.value = EXAMPLE;
  void propose();
});
byId('recheck').addEventListener('click', () => void recheck(false));
byId('confirm').addEventListener('click', () => void recheck(true));
