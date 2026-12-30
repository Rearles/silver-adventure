import type { Env } from './env';
import { readStored, writeStored } from './stored';

const KEY = '_private/story';
const MAX_LENGTH = 20_000;

interface Texts {
  premise: string;
  know: string;
}

/** What the GM wrote for the players to read before they make a character. */
interface Story {
  draft: Texts;
  /** The version the players were given, and when. It stays here when the GM takes it away again. */
  shown: (Texts & { at: number }) | null;
  visible: boolean;
  /** When each player last read it, by player id. */
  readBy: Record<string, number>;
}

const EMPTY: Story = { draft: { premise: '', know: '' }, shown: null, visible: false, readBy: {} };

export async function readStory(env: Env): Promise<Story> {
  return { ...EMPTY, ...(await readStored<Story>(env, KEY))?.value };
}

/** What a player is told. Never the draft, and never who else has read it. */
export function toPlayerStory(story: Story, playerId: string) {
  if (!story.visible || story.shown === null) {
    return { state: story.shown === null ? 'writing' : 'changing' };
  }
  const { premise, know, at } = story.shown;
  const read = story.readBy[playerId] ?? 0;
  return { state: 'shown', premise, know, read: read >= at ? 'yes' : read > 0 ? 'changed' : 'no' };
}

/** Saves the GM's texts. `show` gives them to the players, `hide` takes them away again. */
export async function saveStory(env: Env, body: Record<string, unknown> | null): Promise<string | null> {
  const { premise, know, then } = body ?? {};
  if (typeof premise !== 'string' || typeof know !== 'string') return 'That did not work. Try again.';
  if (premise.length + know.length > MAX_LENGTH) return 'That is too long. Keep both texts under 20,000 letters together.';
  if (then === 'show' && premise.trim() === '' && know.trim() === '') return 'Write something first.';

  const story = await readStory(env);
  story.draft = { premise, know };
  if (then === 'show') {
    // Showing the same words again is not news to anyone who has read them.
    if (story.shown?.premise !== premise || story.shown.know !== know) story.shown = { premise, know, at: Date.now() };
    story.visible = true;
  } else if (then === 'hide') {
    story.visible = false;
  }
  await writeStored(env, KEY, story);
  return null;
}

export async function markStoryRead(env: Env, playerId: string): Promise<void> {
  const story = await readStory(env);
  if (!story.visible || story.shown === null || (story.readBy[playerId] ?? 0) >= story.shown.at) return;
  story.readBy[playerId] = Date.now();
  await writeStored(env, KEY, story);
}
