import { describe, expect, it } from 'vitest';
import { SILHOUETTES } from './silhouettes';
import { npcDraft, statLines } from './npc';

const build = {
  name: 'Test person',
  title: 'Test title',
  race: 'Dwarf',
  age: '40',
  notes: 'Test note',
  bp: 15,
  attr: { STR: 8, TOU: 8, DEX: 6, QUI: 6, INT: 6, WIL: 6, AWR: 6, CHA: 6 },
  skills: { Blades: 8, Stealth: 6 },
  assets: [{ n: 'Tough', r: 4 }],
  gear: [{ n: 'Test item', q: 3 }],
};
const nations = [{ name: 'Test Kingdom', houses: ['Test', 'Other'] }];

describe('npcDraft', () => {
  it('finds the house on the site, and keeps everything else for the GM', () => {
    const { gmNotes, ...rest } = npcDraft({ v: 1, home: 'House test, Elsewhere', build }, nations)!;
    expect(rest).toEqual({
      name: 'Test person',
      title: 'Test title',
      house: 'Test',
      nation: 'Test Kingdom',
      home: 'House test, Elsewhere',
      silhouette: '',
      silhouetteFlipped: false,
    });
    expect(gmNotes.notes).toBe('Test note');
    expect(gmNotes.physicalDescription).toBe('Race: Dwarf, Age: 40');
    expect(gmNotes.stats).toContain('Health: 22');
  });

  it('carries over a portrait that the site has', () => {
    const draft = (silhouette: string) => npcDraft({ build: { ...build, silhouette, silhouetteFlipped: true } }, nations);
    expect(draft(SILHOUETTES[0].id)).toMatchObject({ silhouette: SILHOUETTES[0].id, silhouetteFlipped: true });
    expect(draft('unknown')).toMatchObject({ silhouette: '', silhouetteFlipped: false });
  });

  it('leaves an unknown house open, and turns down anything that is not an NPC', () => {
    expect(npcDraft({ home: 'House Nowhere, Nowhere', build }, nations)).toMatchObject({ house: '', nation: '' });
    for (const data of [null, 'text', {}, { build: {} }, { build: { name: 5 } }]) {
      expect(npcDraft(data, nations)).toBeNull();
    }
  });
});

describe('statLines', () => {
  it('adds what the race gives to what was bought', () => {
    const lines = statLines(build).split('\n');
    expect(lines).toContain('Movement: 4 m');
    expect(lines).toContain('Initiative: d4 + d6');
    expect(lines).toContain('Skills: Blades d8, Stealth d6');
    expect(lines).toContain('Gear: 3 Test item');
    expect(lines[2]).toContain('Toughness d12, ');
  });

  it('copes with a build that has almost nothing in it', () => {
    expect(statLines({})).toContain('Health: 8');
  });
});
