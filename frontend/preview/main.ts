import worker from '../worker/index';
import { fakeEnv } from '../worker/testing/fake-env';

/**
 * Runs the real Worker code inside the page, with made-up people and an in-memory
 * store, so the site can be tried without hosting it. Everything resets on reload.
 */
/** Filled in by build.mjs. */
declare const NATIONS: { name: string; houses: string[] }[];
const HOUSES = NATIONS.flatMap(({ name, houses }) => houses.map((house) => ({ house, nation: name })));
/** The nth house, or the last one there is. */
const inHouse = (n: number) => HOUSES[Math.min(n, HOUSES.length - 1)];
const PASSWORD = 'test-site';
const { env } = fakeEnv({
  GM_PASSWORD: PASSWORD,
  SESSION_SECRET: crypto.randomUUID(),
  PLAYERS: 'Seraf,Winnie,Bex,Luna',
});

async function call(path: string, token: string, body: unknown): Promise<{ token: string }> {
  const headers = { Authorization: `Bearer ${token}` };
  const request = new Request(`https://preview.invalid${path}`, { method: 'POST', headers, body: JSON.stringify(body) });
  return (await worker.fetch(request, env)).json();
}

async function fill(): Promise<void> {
  const { token } = await call('/api/auth', '', { name: 'GM', password: PASSWORD });
  const players = ['Seraf', 'Winnie', 'Bex', 'Luna'];
  for (const name of players) await call('/api/players', token, { id: name.toLowerCase(), name, password: PASSWORD });

  const person = (n: number, silhouette: string | undefined, more: object = {}) => ({
    id: `p${n}`,
    name: `Test person ${n}`,
    ...inHouse(0),
    isAlive: true,
    parentIds: ['p1', 'p2'],
    spouseIds: [],
    generation: 1,
    visibility: 'known',
    hideParentage: false,
    silhouette,
    notes: `What everyone knows about Test person ${n}.`,
    bios: Object.fromEntries(players.map((name) => [name.toLowerCase(), `${name}'s version of Test person ${n}'s biography.`])),
    ...more,
  });
  const couple = { parentIds: [], generation: 0 };
  await call('/api/world/world/nations', token, { nations: NATIONS });
  await call('/api/world/world', token, {
    people: [
      person(1, 'bache-1141', { ...couple, spouseIds: ['p2'], silhouetteFlipped: true }),
      person(2, 'bache-1762', { ...couple, ...inHouse(4), spouseIds: ['p1'], silhouetteFlipped: true }),
      person(3, 'bache-847', { silhouetteFlipped: true }),
      person(4, 'bache-1062', { silhouetteFlipped: true, visibility: 'hidden', visibleTo: ['winnie', 'bex', 'luna'] }),
      person(5, undefined, inHouse(1)),
      person(6, 'bache-1805', { ...inHouse(5), visibility: 'hidden' }),
    ],
  });
  const events = (reveal: boolean) => call('/api/world/world/events', token, {
    events: [
      { id: 'e1', title: 'Test event', description: 'What everyone knows about this event.', versions: { seraf: "Seraf's version of this event.", winnie: "Winnie's version of this event." }, type: 'wedding', startYear: 100, relatedPersonIds: ['p1', 'p2'], nations: [], houses: [], visibility: 'known' },
      { id: 'e2', title: 'Hidden test event', type: 'other', startYear: 120, relatedPersonIds: ['p6'], nations: [], houses: [], visibility: 'hidden' },
      ...reveal ? [{ id: 'e3', title: 'Test event for Winnie', type: 'other', startYear: 130, relatedPersonIds: ['p4'], nations: [], houses: [], visibility: 'hidden', visibleTo: ['winnie'] }] : [],
    ],
  });
  await events(false);
  const page = { type: 'topic', relatedPersonIds: [], relatedEventIds: [], relatedLoreIds: [] };
  await call('/api/world/world/lore', token, {
    lore: [
      { ...page, id: 'l1', title: 'Test page', body: 'A page everyone can read.', versions: { seraf: "Seraf's version of this page." }, visibility: 'known' },
      { ...page, id: 'l2', title: 'Test page for Winnie', body: 'A page only Winnie can read.', visibility: 'hidden', visibleTo: ['winnie'] },
    ],
  });
  // Everyone has visited once. After that Winnie is shown an event, so she has something new.
  for (const name of players) {
    const { token: session } = await call('/api/auth', '', { name, password: PASSWORD });
    const headers = { Authorization: `Bearer ${session}` };
    await worker.fetch(new Request('https://preview.invalid/api/world/world/news', { headers }), env);
  }
  await events(true);
}

const ready = fill();
const realFetch = globalThis.fetch.bind(globalThis);
globalThis.fetch = async (input, init) => {
  if (typeof input !== 'string' || !input.startsWith('/api/')) return realFetch(input, init);
  await ready;
  return worker.fetch(new Request(`https://preview.invalid${input}`, init), env);
};
// Nobody else is connected to a preview.
(globalThis as { WebSocket?: unknown }).WebSocket = undefined;

// The portraits travel in one file here, so a preview is a handful of files, not 140.
const portraits = realFetch('silhouettes.json').then((response) => response.json() as Promise<Record<string, string>>);
const src = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src')!;
Object.defineProperty(HTMLImageElement.prototype, 'src', {
  ...src,
  set(this: HTMLImageElement, value: string) {
    if (!value.startsWith('silhouettes/')) return src.set!.call(this, value);
    void portraits.then((files) => src.set!.call(this, `data:image/webp;base64,${files[value.slice('silhouettes/'.length)]}`));
  },
});
