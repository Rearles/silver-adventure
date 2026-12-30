// The rules of character creation, chapter 2 of the Age of Aether core rulebook, as numbers and short notes.
// Page numbers are the ones printed in the book. No page text is copied here.
const POOL = {
  attr: [0, 48, 52, 56, 62, 68], skill: [0, 40, 48, 56, 64, 72], res: [0, 1000, 5000, 20000, 50000, 100000],
  spell: [0, 0, 0, 15, 25, 35], mast: [0, 0, 0, 3, 7, 14], save: [0, -2, 0, 1, 2, 3]
};
const MAGIC = ['', 'Null', 'Mundane', 'Caster', 'Mage', 'Conjurer'];
const ATTR = ['STR', 'TOU', 'DEX', 'QUI', 'INT', 'WIL', 'AWR', 'CHA'];
const ATTRNAME = {STR: 'Strength', TOU: 'Toughness', DEX: 'Dexterity', QUI: 'Quickness', INT: 'Intelligence', WIL: 'Willpower', AWR: 'Awareness', CHA: 'Charisma'};
const BODY = ['STR', 'TOU', 'DEX', 'QUI'];
// a: attribute steps, s: skill steps, v: base speed, x: anything else
const RACES = {
  Minotaur: {slot: 5, p: 21, v: 4, a: {STR: 2, TOU: 2, WIL: 2, CHA: -1}, s: {Wilderness: 1, Stealth: -1}, x: 'Infrared vision. Horns, d6 lethal.'},
  Sasquatch: {slot: 5, p: 21, v: 3, a: {STR: 1, DEX: -1, WIL: 2, AWR: 2, CHA: 1}, s: {Wilderness: 1, Stealth: 1}, x: ''},
  Clockgeist: {slot: 4, p: 19, v: 3, a: {QUI: -1, INT: 2, WIL: 1, AWR: 1}, s: {}, x: 'Astral vision, 5 m. Does not breathe. Immune to poison. Healed by magic, Heal or Mechanics, not by rest.'},
  Orc: {slot: 4, p: 21, v: 3, a: {STR: 2, TOU: 2, INT: -1, WIL: 1, CHA: -1}, s: {Athletics: 2}, x: 'Infrared vision.'},
  Dwarf: {slot: 3, p: 20, v: 2, a: {STR: 1, TOU: 2, QUI: -1, WIL: 1}, s: {}, x: 'Infrared and low-light vision.'},
  Elf: {slot: 3, p: 20, v: 3, a: {TOU: -1, DEX: 1, QUI: 1, CHA: 2}, s: {}, x: 'Low-light vision.'},
  Gnome: {slot: 2, p: 20, v: 2, a: {STR: -1, DEX: 1, INT: 2, WIL: -1}, s: {Perception: 1, Engineering: 1}, x: ''},
  Human: {slot: 2, p: 20, v: 3, a: {}, s: {}, x: ''},
  Goblin: {slot: 1, p: 20, v: 2, a: {STR: -1, TOU: -1, QUI: -1, AWR: 2}, s: {Acrobatics: 1, Stealth: 1}, x: 'Low-light vision.'},
  Sprite: {slot: 1, p: 21, v: 2, a: {STR: -2, TOU: -1, DEX: 1}, s: {Stealth: 1, 'Thrown Weapons': -1}, x: 'Flies, using Athletics (Fly) with +2 steps.'}
};
// [name, ratings, page, note, list to choose from, what to write in]
const ASSETS = [
  ['Affinity', [4, 8], 55, 'Its school costs 1 less force to learn and 1 less drain. At 4, the opposing school costs 1 more. Magic 3 or higher.', ['Shadow', 'Light', 'Energy', 'Spirit']],
  ['Ambidextrous', [2], 56, 'No off-hand penalty.'],
  ['Aptitude', [4, 6], 56, 'Branches of the one d12 skill can start at d12+d2. At 6, d12+d4, and focus points count double.'],
  ['Attractive', [2, 4], 56, '+2 steps where looks matter. At 4, focus points count double.'],
  ['Attuned to Nature', [2], 56, '+2 steps where empathy with nature helps.'],
  ['Bland', [2], 56, 'INT + AWR against 20 to describe them.'],
  ['Contortionist', [2], 56, '+2 steps where flexibility helps.'],
  ['Die Hard', [4], 56, 'Stays conscious at 0 health at -1 step. TOU + WIL to stay up when stun alone fills health.'],
  ['Exceptional Attribute', [8], 57, 'One attribute can be bought one step higher.', ATTR],
  ['Good First Impression', [2], 57, '+2 steps on social skills with someone new.'],
  ['Good Name', [2, 4], 57, '+2 steps where reputation helps. At 4, focus points count double.'],
  ['Grit', [2, 4], 57, '+2 steps on Will against fear. At 4, almost never shaken.'],
  ['Gut Instinct', [2, 4, 6, 8], 57, '1 yes or no question per session for every 2 points.'],
  ['Hard-Hitter', [4], 57, 'Unarmed strikes deal bludgeoning damage.'],
  ['High Pain Tolerance', [4, 8], 57, 'Ignores 1 step of damage penalty. At 8, 2 steps.'],
  ['Highly Educated', [2, 4], 57, 'Knowledge points INT x7 and native literacy. At 4, INT x9, languages INT x2, literate in all.'],
  ['Home Turf', [2, 4, 6, 8], 57, 'On home ground, +2 steps social and +4 steps knowledge.', null, 'Where'],
  ['Improved Initiative', [2, 4, 6, 8], 57, 'Adds a die of this size to initiative.'],
  ['Linguist', [2], 57, 'Language points INT x2.'],
  ['Lucky', [2, 4, 6, 8], 58, 'Re-rolls 1 skill roll per session for every 2 points.'],
  ['Magically Resistant', [4, 8], 58, 'd8 against astral and dual spells, tables on p. 58. Magic 1 or 2 only.'],
  ['Natural Leader', [4], 58, '+1 step to be followed. Followers get +1 step on Will.'],
  ['Photographic Memory', [2], 58, 'Memory checks succeed unless botched.'],
  ['Quick Healer', [4], 58, 'Half the time between healing checks.'],
  ['Sociable', [4, 6], 58, '500 sc of free contacts. At 6, further contacts cost 75%, +1 step with contacts.'],
  ['Spirit Affinity', [2], 58, 'One kind of spirit is friendly. +2 steps with it.', null, 'Kind of spirit'],
  ['Tough', [2, 4, 6, 8], 58, '+1 health for every 2 points.']
];
const FLAWS = [
  ['Addiction', [2, 4, 6], 58, 'Costs 50, 100 or 200 sc an adventure, or penalties apply.', null, 'To what'],
  ['Allergy', [2, 4], 59, 'At 2, common and mild or rare and deadly. At 4, common and deadly.', null, 'To what'],
  ['Amorous', [2], 59, 'Will save or must woo.'],
  ['Amputee', [2, 4, 6], 59, 'At 2 a hand, at 4 an arm or leg, at 6 two limbs.', ['Hand', 'Arm', 'Leg', 'Two arms', 'Two legs', 'An arm and a leg']],
  ['Antisocial', [4], 59, '-2 steps social. Social skills and contacts cost double, no free contact.'],
  ['Bad Name', [2, 4], 59, '-2 steps social. At 4, -3 steps and 2 focus points per step.'],
  ['Combat Paralysis', [8], 60, 'Frozen for up to 5 rounds at the start of a fight. WIL x2 shortens it.'],
  ['Compulsive Liar', [2], 60, 'Will save to tell the truth.'],
  ['Crude', [2], 60, '-2 steps social in polite company.'],
  ['Dull Sense', [2, 4, 6, 8], 60, 'Minus this many steps with one sense. Smell stops at 4, touch at 6.', ['Sight', 'Hearing', 'Smell', 'Touch']],
  ['Easily Angered', [2, 4], 61, 'WIL x2 or escalates. At 4, one WIL die only.'],
  ['Easily Flustered', [2], 61, '-2 steps on attributes when startled.'],
  ['Egotistic', [2], 61, 'WIL + CHA to avoid taking credit.'],
  ['Fastidious', [2], 61, '-1 step WIL and AWR while dishevelled.'],
  ['Gremlins', [4], 61, 'Complex machines fail when touched.'],
  ['Gullible', [2], 61, '-3 steps on attributes to spot a lie.'],
  ['Hemophiliac', [6], 61, 'Wounds bleed 1 a round until treated.'],
  ['Hero Worship', [2], 61, 'One person can do no wrong.', null, 'Whom'],
  ['Hideous', [2, 4], 61, '-2 steps social where looks matter. At 4, -4 steps on all of it.'],
  ['Incompetent', [2], 61, 'One skill: no untrained checks and no focus points.', null, 'Skill'],
  ['Infirm', [4], 62, 'One physical attribute is d2.', BODY],
  ['Kleptomaniac', [2], 62, 'Will save or tries to steal it.'],
  ['Lightweight', [2], 62, '-2 steps on saves against poison and disease.'],
  ['Memorable', [2], 62, 'Others get +2 steps to recognise them.'],
  ['Nemesis', [2, 4, 6, 8], 62, 'Shows up more often and stronger as the rating rises.', null, 'Who'],
  ['Not All There', [2, 4], 62, '-2 steps social. At 4, -4 steps.'],
  ['Overconfident', [2], 62, 'WIL + AWR to refuse a dangerous challenge.'],
  ['Paranoid', [2, 4, 6, 8], 62, 'Up to 1 to 4 times a session, WIL + AWR or unsettled.'],
  ['Personal Code', [2, 4], 63, 'At 2, some trouble. At 4, regular danger.', null, 'The code'],
  ['Phobia', [2, 4, 6, 8], 63, 'Will save against twice the rating, or minus half the rating in steps.', null, 'Of what'],
  ['Portly', [2], 63, '-2 steps Athletics, -1 speed. Clothes and armor cost 10% more.'],
  ['Prejudiced', [2], 63, '-2 steps social with one group. Will save of 8 to attack others first.', null, 'Against'],
  ['Radically Honest', [2], 63, '-2 steps Deceit.'],
  ['Scrawny', [2], 63, '-1 step on strength-based Athletics and on intimidation.'],
  ['Small For Your Size', [2], 63, '-1 speed, -1 step on size-based Athletics, carries three quarters.'],
  ['Soft', [4], 63, 'Any damage gives another -1 step.'],
  ['Spirit Bane', [2], 63, 'One kind of spirit is hostile. -2 steps with it.', null, 'Kind of spirit'],
  ['Stingy', [2], 64, 'WIL x2 to spend money.'],
  ['Uneducated', [4], 64, 'Knowledge points INT x4. Native language only, no literacy.'],
  ['Unlucky', [2, 4, 6, 8], 64, 'You can force 1 re-roll per session for every 2 points.'],
  ['Wanted', [2, 4, 6, 8], 64, 'The hunt grows more serious with the rating.', null, 'For what'],
  ['Weak-Minded', [2], 64, '-2 steps against persuasion, mind magic and lies.']
];
const SKILLS = [
  ['Social', ['Deceit', 'Handle Animal', 'Interaction', 'Market']],
  ['Physical', ['Acrobatics', 'Athletics', 'Perception', 'Stealth']],
  ['Technical', ['Engineering', 'Heal', 'Mechanics', 'Navigation', 'Wilderness']],
  ['Mounted and vehicles', ['Ride', 'Drive', 'Helm', 'Pilot']],
  ['Combat', ['Axes', 'Blades', 'Clubs', 'Grappling', 'Lashing Weapons', 'Polearms', 'Unarmed', 'Thrown Weapons', 'Projectile Weapons', 'Pistols', 'Longarms', 'Heavy Weapons', 'Artillery']],
  ['Magic', ['Elementism', 'Physiomancy', 'Sorcery', 'Spellcraft', 'Conjuration']]
];
const SOCIAL = SKILLS[0][1], SCHOOLS = SKILLS[5][1];
const BRANCHES = {
  Deceit: 'Forge,Lie,Disguise,Innuendo', 'Handle Animal': 'Emote,Train,Control,Zoology,Veterinary Medicine', Interaction: 'Diplomacy,Etiquette,Gather Information,Intimidate,Leadership,Seduction', Market: 'Appraise,Barter,Sell',
  Acrobatics: 'Balance,Escape Artist,Jump,Gymnastics', Athletics: 'Climb,Sprint,Swim,Fly', Perception: 'Search,Sense Motive,Smell,Spot,Listen', Stealth: 'Hide,Move Silently,Conceal,Sleight of Hand',
  Engineering: 'Aeronautical Design,Architecture,Demolitions,Industrial Design,Mechanical Design,Reverse-Engineer', Heal: 'First Aid,Medicate,Recuperate,Surgery', Mechanics: 'Build,Repair,Dismantle,Disarm Device,Jury-Rig', Navigation: 'Cartography,Dead Reckoning,Maritime Navigation,Terrestrial Navigation,Surveying', Wilderness: 'Forage,Survival,Track,Wilderness Travel',
  Ride: 'Equine,Camels,Elephants,Yaks', Drive: 'Cart,Wagon,Carriage,Stagecoach', Helm: 'Boat,Sailboat,Steamboat,Steamship,Submersible,Tall Ship', Pilot: 'Airship,Broomstick,Balloon,Carpet',
  Axes: 'Battle Axe,Greataxe,Hatchet,Pickaxe,Light Pick,Pioneer\'s Axe,Tomahawk', Blades: 'Broadsword,Dagger,Cutlass,Rapier,Saber,Smallsword', Clubs: 'Club,Hammer,Mace,Maul,Sap,Warhammer', Grappling: 'Disarm,Immobilize,Move,Push,Trip', 'Lashing Weapons': 'Bullwhip,Chain,Flail', Polearms: 'Bayonet,Glaive,Halberd,Lance,Quarterstaff,Spear,Spontoon', Unarmed: 'Incapacitation,Covert Combat,Striking,Natural Weapon', 'Thrown Weapons': 'Bolo,Grenade,Javelin,Rock,Shuriken,Throwing Knife,Tomahawk', 'Projectile Weapons': 'Blowguns,Bows,Crossbows,Slings', Pistols: 'Belt Pistols,Horse Pistols,Pocket Pistols,Revolving Pistols,Rifled Pistols', Longarms: 'Blunderbusses,Carbines,Fusils,Muskets,Rifles', 'Heavy Weapons': 'Defense Repeaters,Rockets,Shoulder Mortars,Swivel Guns,Wall Guns', Artillery: 'Cannons,Carronades,Howitzers,Mortars,Rockets',
  Elementism: 'Creations,Dynamancy,Stoichiomancy', Physiomancy: 'Augmentations,Cures,Curses,Transformations', Sorcery: 'Charms,Compulsions,Illusions,Obfuscations', Spellcraft: 'Divinations,Manipulations,Necromancy,Telekinetics,Unmagic', Conjuration: 'Banishing,Binding,Summoning'
};
const CLASS = {Creations: 'Elementism', Dynamancy: 'Elementism', Stoichiomancy: 'Elementism', Augmentations: 'Physiomancy', Cures: 'Physiomancy', Curses: 'Physiomancy', Transformations: 'Physiomancy', Charms: 'Sorcery', Compulsions: 'Sorcery', Illusions: 'Sorcery', Obfuscations: 'Sorcery', Divination: 'Spellcraft', Manipulation: 'Spellcraft', Telekinetics: 'Spellcraft', Necromancy: 'Spellcraft', Unmagic: 'Spellcraft', Banishment: 'Conjuration', Summoning: 'Conjuration', Binding: 'Conjuration'};
const AFFINITY = {Shadow: ['Sorcery', 'Physiomancy'], Light: ['Physiomancy', 'Sorcery'], Energy: ['Elementism', 'Spellcraft'], Spirit: ['Spellcraft', 'Elementism']};
const LEVELS = {0: ['Forbidden', 0, 0], 1: ['Adept', 6, 3], 2: ['Practitioner', 12, 6], 4: ['Master', 99, 99]}; // points: name, highest skill, highest force
const LIFE = {Street: 0, Squatter: 10, Slumming: 100, Average: 500, Classy: 1000, Luxurious: 10000};
const CONTACT = [[0, 10, 20, 50, 100], [0, 10, 20, 50, 100], [0, 1, 2, 5, 10]]; // influence, loyalty, ability
// [name, damage, armor piercing, reach or range, note, price, kg]. Chapter 8.
const WEAPONS = [
  ['Battle Axe', 'd8', '', '', '', 35, 10], ['Greataxe', 'd10', '', '', 'Two-handed', 20, 15], ['Hatchet', 'd4', '', '', '', 6, 6], ['Pickaxe', 'd8', '2', '', 'Two-handed', 8, 14], ["Pioneer's Axe", 'd8', '', '', 'Two-handed', 12, 8], ['Tomahawk', 'd6', '', 'STR/2', 'd4 in the hand', 8, 3], ['War Pick', 'd4', '3', '', '', 4, 9],
  ['Broadsword', 'd10', '', '', 'STR d8', 35, 3], ['Cutlass', 'd6', '', '', '', 10, 2], ['Dagger', 'd4', '', '', 'Conceal +2', 5, 1], ['Rapier', 'd8', '', '1 m', '', 20, 3], ['Saber', 'd8', '', '', '', 15, 2], ['Smallsword', 'd6', '', '', '', 20, 2],
  ['Club', 'd6 B', '', '', 'Armor +1', 2, 4], ['Hammer', 'd4 B', '', '', 'Small', 3, 4], ['Mace', 'd8 B', '2', '', 'STR d8', 12, 10], ['Maul', 'd10 B', '2', '', 'Two-handed', 60, 20], ['Sap', 'd4 S', '', '', 'Armor +3, stun', 5, 2], ['Warhammer', 'd6 B', '2', '', '', 12, 17],
  ['Bullwhip', 'd2', '', '3 m', 'Armor +5, conceal +3', 1, 4], ['Weapon Chain', 'd4', '', '1 m', 'Conceal +1', 25, 17], ['Flail', 'd8', '', '', '', 8, 12],
  ['Bayonet', 'd6', '', '1 m', 'Bleed 1', 10, 2], ['Glaive', 'd10', '', '2 m', '', 20, 11], ['Halberd', 'd10 / d8', '', '1 m', 'Combined', 35, 6], ['Lance', 'd8', '', '1 m', '', 25, 6], ['Spear', 'd10', '1', '2 m', '', 10, 10], ['Spontoon', 'd8', '1', '1 m', '', 5, 6], ['Quarterstaff', 'd6 B', '', '1 m', '', 2, 4],
  ['Bolo', '', '', 'STR/3', 'Entangles', 15, 12], ['Javelin', 'd8', '', 'STR', '', 10, 4], ['Shuriken', 'd4', '', 'STR/2', 'Conceal +4', 5, .25], ['Throwing Knife', 'd4', '', 'STR/2', 'Conceal +3', 2, 1],
  ['Grenade, Acid', '', '', '', 'p. 162', 150, 3], ['Grenade, Explosive', '2d12', '', '', '-4 steps per m', 200, 6], ['Grenade, Flash', 'd6', '', '', 'p. 162', 100, 4], ['Grenade, Incendiary', 'd8', '', '', 'p. 162', 150, 3], ['Grenade, Smoke', '', '', '', 'Smoke', 75, 6], ['Grenade, Spherical Case', '2d12', '', '', '-2 steps per m', 350, 5], ['Grenade, Thunder Bomb', 'd6', '', '', 'p. 162', 100, 4],
  ['Hand Crossbow', 'd4', '', '10 m', '', 100, 2], ['Heavy Crossbow', 'd10', '2', '40 m', '5 actions to load', 500, 20], ['Light Crossbow', 'd6', '', '20 m', '', 35, 8], ['Medium Crossbow', 'd8', '1', '30 m', '3 actions to load', 200, 13], ['Longbow', 'd8', '', '25 m', 'STR d10', 90, 2], ['Shortbow', 'd6', '', '20 m', 'STR d8', 60, 2], ['Sling', 'd4 B', '', '15 m', '', 10, 0],
  ['Belt Pistol', 'd6', '2', '5 m', 'Conceal +2', 40, 2], ['Horse Pistol', 'd8', '2', '6 m', 'Conceal +1', 56, 3], ['Pocket Pistol', 'd4', '2', '3 m', 'Conceal +4', 30, 1],
  ['Blunderbuss', '2d8/d8/d4', '2', '6 m', '', 100, 8], ['Carbine', 'd8', '2', '10 m', '', 80, 5], ['Fusil', 'd6', '2', '15 m', '', 60, 6], ['Musket', 'd10', '2', '12 m', '', 100, 7],
  ['Defense Repeater', 'd10', '2', '20 m', '', 2000, 40], ['Shoulder Mortar', 'Grenade', '', '25 m', '', 450, 15], ['Swivel Gun', 'Grape', '4', '30 m', '', 200, 35], ['Wall Gun', 'd12', '3', '30 m', 'Needs a brace', 250, 20]
];
// [name, armor die, highest dexterity, skill penalty, drain, highest conceal, price, kg]. Table 8.6, p. 173.
const ARMOR = [
  ['Armored Coat', 'd6', 'd8', '-3', '+3', 'd6', 1500, 10], ['Buff Coat', 'd2', 'd12', '-1', '+0', '', 500, 2], ['Brigandine Waistcoat', 'd6', 'd10', '-1', '+1', 'd6', 3000, 8], ['Plate Vest', 'd4', 'd10', '-2', '+2', 'd4', 1000, 8], ['Cuirass', 'd6', 'd8', '-2', '+3', 'd2', 7000, 13],
  ['Buckler', '+1P +1D', 'd12', '+0', '+0', '', 50, 1], ['Targe', '+1P +1D', 'd10', '-1', '+0', '', 250, 3], ['Scutum', '+2P +2D', 'd8', '-2', '+1', '', 1100, 7],
  ['Leather Cap', 'd2', '', '', '', '', 10, 1], ['Iron Hat', 'd4', '', '0', '', 'd8', 500, 5], ['Coif', 'd4', '', '-1', '', '', 100, 3], ['Steel Helmet', 'd6', '', '-1', '', '', 300, 7], ['Armored Goggles', '', '', '-1', '', '', 4000, 1]
];

const num = x => Number.isFinite(+x) ? +x : 0;
const arr = x => Array.isArray(x) ? x : [];
/* 14 is d12+d2, 24 is 2d12, 26 is 2d12+d2 */
function die(n) {
  if (n <= 0) return 'none';
  if (n <= 12) return 'd' + n;
  const k = Math.floor(n / 12), r = n % 12;
  return (k > 1 ? k + 'd12' : 'd12') + (r ? '+d' + r : '');
}
const sc = n => Number(n.toFixed(1)).toLocaleString('en-US') + ' sc';

function blank() {
  return {name: '', house: '', nation: '', title: '', age: '', height: '', weight: '', gender: '', eyes: '', hair: '', religion: '', notes: '',
    bp: 15, slots: {attr: 3, skill: 3, magic: 3, res: 3}, race: '', human: {pick: 'attr', attr: 'STR'}, assets: [], flaws: [],
    extra: {attr: 0, active: 0, know: 0, lang: 0, spell: 0, mast: 0},
    attr: Object.fromEntries(ATTR.map(a => [a, 6])), mast: {}, spells: [], skills: {}, branches: [], know: [], langs: [{n: '', r: 8, lit: false}],
    life: '', gear: [], contacts: []};
}

// What counts as clothing for Portly (p. 63).
const CLOTHES = ['Worker\'s Outfit', 'Common Attire', 'Fancy Suit', 'Opulent Threads', 'Greatcoat or cloak', 'Longcoat', 'Oilskins', 'Arctic Outfit', 'Desert Outfit'];

/* Works out every total and lists what breaks a rule ("rule") or what the book advises against ("advice").
   R is what the GM allows: tenths of the money that must be spent, two slots at 5 or at 1, schools at Master.
   Left out, the book's own numbers count, and two 5s or two 1s are only advice. */
function work(b, R = {}) {
  const issues = [], bad = (step, text, page) => issues.push({kind: 'rule', step, text, page}), hint = (step, text, page) => issues.push({kind: 'advice', step, text, page});
  const race = RACES[b.race], S = {...b.slots, race: race ? race.slot : num(b.slots.race)};
  const A = n => b.assets.filter(q => q.n === n), F = n => b.flaws.filter(q => q.n === n), rate = (l, n) => l(n).reduce((m, q) => Math.max(m, num(q.r)), 0);
  const human = b.race === 'Human' ? b.human.pick : '';

  const bpUsed = S.attr + S.skill + S.magic + S.race + S.res;
  if (!race) bad('race', 'Choose a race.', 18);
  if (bpUsed > b.bp) bad('slots', `The slots cost ${bpUsed} build points, and there are ${b.bp}.`, 17);
  else if (race && bpUsed < b.bp && bpUsed < 25) hint('slots', `${b.bp - bpUsed} build ${b.bp - bpUsed === 1 ? 'point is' : 'points are'} not used.`, 17);
  const all = Object.values(S);
  const twice = R.twos === false ? bad : hint;
  if (b.bp <= 15 && !R.twos) {
    if (all.filter(x => x === 5).length > 1) twice('slots', 'Two slots at 5. The book asks GMs to forbid this.', 18);
    if (all.filter(x => x === 1).length > 1) twice('slots', 'Two slots at 1. The book asks GMs to forbid this.', 18);
  }

  // Qualities
  const aSum = b.assets.reduce((n, q) => n + num(q.r), 0), fSum = b.flaws.reduce((n, q) => n + num(q.r), 0);
  const free = human === 'asset' && b.assets.some(q => num(q.r) === 2) ? 2 : 0;
  if (human === 'asset' && !free) bad('qual', 'The human bonus is a free rating 2 asset, and none is chosen yet.', 20);
  const net = fSum - (aSum - free);
  if (Math.abs(net) > 6) bad('qual', `Assets and flaws differ by ${Math.abs(net)}. The limit is 6.`, 22);
  if (b.assets.length > 5) bad('qual', 'More than 5 assets.', 22);
  if (b.flaws.length > 5) bad('qual', 'More than 5 flaws.', 22);
  for (const n of ['Affinity', 'Aptitude', 'Exceptional Attribute']) if (A(n).length > 1) bad('qual', `${n} can only be taken once.`, n === 'Affinity' ? 55 : n === 'Aptitude' ? 56 : 57);
  if (A('Bland').length && F('Memorable').length) bad('qual', 'Bland and Memorable cannot be taken together.', 56);
  if (A('Affinity').length && S.magic < 3) bad('qual', 'Affinity needs magic slot 3 or higher.', 55);
  if (A('Magically Resistant').length && S.magic > 2) bad('qual', 'Magically Resistant needs magic slot 1 or 2.', 58);
  for (const q of [...b.assets, ...b.flaws]) {
    const d = [...ASSETS, ...FLAWS].find(x => x[0] === q.n);
    if (d && d[4] && !q.pick) bad('qual', `${q.n}: choose which one.`, d[2]);
  }
  for (const q of F('Dull Sense')) if (q.pick === 'Smell' && q.r > 4 || q.pick === 'Touch' && q.r > 6) bad('qual', `Dull Sense (${q.pick}) stops at ${q.pick === 'Smell' ? 4 : 6}.`, 60);
  const limb = {Hand: 2, Arm: 4, Leg: 4, 'Two arms': 6, 'Two legs': 6, 'An arm and a leg': 6};
  for (const q of F('Amputee')) if (q.pick && limb[q.pick] !== q.r) bad('qual', `Amputee (${q.pick}) is rating ${limb[q.pick]}.`, 59);

  // Points left over from flaws
  const have = Math.max(0, Math.min(6, net)), E = {};
  for (const k of ['attr', 'active', 'know', 'lang', 'spell', 'mast']) E[k] = have ? num(b.extra[k]) : 0;
  const exUsed = E.attr + E.active + E.know + E.lang + E.spell + E.mast * 2;
  if (exUsed > have) bad('qual', `${exUsed} spare flaw points are spent and there are ${have}.`, 22);
  else if (exUsed < have) hint('qual', `${have - exUsed} spare flaw ${have - exUsed === 1 ? 'point' : 'points'} to spend.`, 22);
  if (E.spell && S.magic < 3) bad('qual', 'Spell points need magic slot 3 or higher.', 22);
  if (E.mast && S.magic < 2) bad('qual', 'A Null cannot learn magic.', 24);

  // Attributes
  const attr = {}, exc = A('Exceptional Attribute')[0]?.pick, inf = F('Infirm')[0]?.pick;
  let aUsed = 0;
  for (const a of ATTR) {
    const mod = (race?.a[a] || 0) + (human === 'attr' && b.human.attr === a ? 1 : 0);
    const min = inf === a ? Math.max(2, 2 - 2 * mod) : Math.max(4, 4 - 2 * mod), max = inf === a ? min : exc === a ? 14 : 12;
    const base = Math.min(max, Math.max(min, num(b.attr[a])));
    attr[a] = {base, mod, min, max, val: base + 2 * mod};
    aUsed += base;
  }
  const aHave = POOL.attr[S.attr] + Math.min(0, net) + E.attr;
  const over = (step, what, used, pool, page, soft) => {
    if (used > pool) bad(step, `${used - pool} too many ${what}.`, page);
    else if (used < pool) (soft ? hint : bad)(step, `${pool - used} ${what} left to spend.`, page);
  };
  over('attr', 'attribute points', aUsed, aHave, 22);

  // Magic
  const mHave = POOL.mast[S.magic] + E.mast, mast = {};
  let mUsed = 0;
  for (const s of SCHOOLS) { mast[s] = LEVELS[num(b.mast[s])] ? num(b.mast[s]) : 0; mUsed += mast[s]; }
  if (S.magic === 1 && mUsed) bad('magic', 'A Null cannot use any school of magic.', 24);
  if (S.magic < 5 && mast.Conjuration) bad('magic', 'Only a Conjurer can use Conjuration.', 24);
  if (S.magic === 5 && SCHOOLS.some(s => !mast[s])) bad('magic', 'A Conjurer needs at least Adept in all five schools.', 24);
  const masters = SCHOOLS.filter(s => mast[s] === 4).length;
  if (S.magic === 4 && masters > 1) bad('magic', 'A Mage can only be Master of one school.', 24);
  const most = R.masters ?? 3;
  if (most && masters > most) hint('magic', `The book suggests no more than ${most} Master schools.`, 24);
  if (mHave || mUsed) over('magic', 'school points', mUsed, mHave, 24, true);
  const aff = A('Affinity')[0], [less, more] = AFFINITY[aff?.pick] || [];
  const price = x => { const s = x.s || CLASS[x.c]; return Math.max(1, num(x.f) - (s === less ? 1 : 0) + (s === more && num(aff.r) === 4 ? 1 : 0)); };
  let spUsed = 0;
  for (const x of b.spells) {
    const s = x.s || CLASS[x.c], L = LEVELS[mast[s]] || LEVELS[0];
    spUsed += price(x);
    if (num(x.f) > L[2]) bad('magic', L[1] ? `${x.n} is force ${x.f}. ${L[0]} in ${s} stops at ${L[2]}.` : `${x.n} needs ${s}, which is Forbidden.`, 25);
  }
  const spHave = POOL.spell[S.magic] + E.spell;
  if (spHave || spUsed) over('magic', 'spell points', spUsed, spHave, 24, true);

  // Active skills
  const skills = {}, anti = F('Antisocial').length > 0;
  let sUsed = 0, d12 = 0, d10 = 0, top = '';
  for (const [, list] of SKILLS) for (const s of list) {
    const base = num(b.skills[s]), mod = race?.s[s] || 0, L = SCHOOLS.includes(s) ? LEVELS[mast[s]] : null;
    const off = L ? {0: 0, 1: 0, 2: 2, 4: 4}[mast[s]] : 0, cost = Math.max(0, base - off) * (anti && SOCIAL.includes(s) ? 2 : 1);
    skills[s] = {base, mod, cost, val: Math.max(0, base + 2 * mod), off};
    sUsed += cost;
    if (base >= 12) { d12++; top = top || s; } else if (base === 10) d10++;
    if (L && base > L[1]) bad('skill', L[1] ? `${s} stops at ${die(L[1])} for ${L[0]}.` : `${s} needs at least Adept in that school.`, 25);
  }
  if (d12 > 1 || d12 === 1 && d10 > 2 || !d12 && d10 > 4) bad('skill', 'Start with one d12 and two d10s, or four d10s. Everything else is d8 or lower.', 26);
  const apt = rate(A, 'Aptitude'), aptUp = apt ? apt - 2 : 0, branches = [];
  if (apt && !top) bad('skill', 'Aptitude needs one skill at d12.', 56);
  if (apt && top) for (const n of arr(b.branches)) { branches.push({n, val: 12 + aptUp}); sUsed += aptUp; }
  if (branches.length && SCHOOLS.includes(top) && mast[top] < 4) bad('skill', `Going past d12 in ${top} needs Master.`, 25);
  over('skill', 'skill points', sUsed, POOL.skill[S.skill] + E.active * 2 + (human === 'skill' ? 4 : 0), 26, true);

  // Knowledge and languages
  const I = attr.INT.val, edu = rate(A, 'Highly Educated'), un = F('Uneducated').length > 0;
  const kHave = I * (un ? 4 : edu === 4 ? 9 : edu === 2 ? 7 : 5) + E.know * 2, kUsed = b.know.reduce((n, k) => n + num(k.r), 0);
  over('skill', 'knowledge points', kUsed, kHave, 26, true);
  if (edu && un) bad('qual', 'Highly Educated and Uneducated contradict each other.', 64);
  const lHave = un ? 0 : I * (edu === 4 || A('Linguist').length ? 2 : 1) + E.lang * 2;
  let lUsed = 0;
  const lit = (l, i) => l.lit && !(edu === 4 || edu === 2 && i === 0) ? 2 : 0;
  b.langs.forEach((l, i) => { lUsed += (i ? num(l.r) : Math.max(0, num(l.r) - 8)) + lit(l, i); });
  if (un && (b.langs.length > 1 || num(b.langs[0]?.r) > 8 || b.langs.some(l => l.lit))) bad('skill', 'Uneducated allows only a native language at d8, with no literacy.', 64);
  else if (!un) over('skill', 'language points', lUsed, lHave, 26, true);

  // Money
  const cash = POOL.res[S.res], third = Math.floor(cash / 3), soc = rate(A, 'Sociable');
  const credit = (anti ? 0 : 100) + (soc ? 500 : 0);
  const cPrice = c => CONTACT[0][num(c.i)] * CONTACT[1][num(c.l)] * CONTACT[2][num(c.a)] * (anti ? 2 : 1);
  const cSum = b.contacts.reduce((n, c) => n + cPrice(c), 0), cPay = Math.max(0, cSum - credit) * (soc === 6 ? .75 : 1);
  const each = g => F('Portly').length && (g.k === 'a' || CLOTHES.includes(g.n)) ? Math.round(num(g.c) * 110) / 100 : num(g.c);
  const gear = b.gear.reduce((n, g) => n + num(g.q) * each(g), 0), life = LIFE[b.life] || 0;
  const spent = gear + cPay + life, left = cash - spent, keep = Math.round(cash * (10 - (R.tenths ?? 9))) / 10;
  if (!b.life) bad('res', 'Choose a lifestyle.', 27);
  if (spent > cash) bad('res', `${sc(spent - cash)} over budget.`, 27);
  else if (left > keep) bad('res', `${sc(left)} left. Only ${sc(keep)} can be kept as cash.`, 27);
  for (const g of b.gear) if (each(g) > third) bad('res', `${g.n || 'An item'} costs more than a third of the starting money, ${sc(third)}.`, 27);
  for (const c of b.contacts) if (cPrice(c) > third && cPrice(c) > credit) bad('res', `The contact ${c.n || ''} costs more than a third of the starting money, ${sc(third)}.`.replace('  ', ' '), 27);

  // Derived
  const health = attr.TOU.val + attr.WIL.val + Math.floor(rate(A, 'Tough') / 2);
  const init = [attr.QUI.val, attr.AWR.val, rate(A, 'Improved Initiative')].filter(Boolean).map(die).join(' + ');
  const legs = F('Amputee')[0]?.pick, half = Math.floor(attr.QUI.val / 2);
  let move = race ? race.v + half : 0;
  if (legs === 'Leg' || legs === 'An arm and a leg') move = Math.max(1, half - 1);
  if (race) move = Math.max(1, move - F('Portly').length - F('Small For Your Size').length);
  if (legs === 'Two legs') move = 0;
  const special = [race?.x, S.magic === 1 ? 'Null: magic items do not work, and spells on them can misfire (p. 24).' : S.magic === 2 ? 'Mundane: passive magic items only.' : ''].filter(Boolean).join(' ');

  if (!b.name.trim()) hint('done', 'No name yet.', 27);
  return {S, bpUsed, net, have, exUsed, E, aSum, fSum, free, attr, aUsed, aHave, mast, mUsed, mHave, spUsed, spHave, price, skills, top, apt, aptUp, branches,
    sUsed, sHave: POOL.skill[S.skill] + E.active * 2 + (human === 'skill' ? 4 : 0), kUsed, kHave, lUsed, lHave, un, edu, cash, third, credit, cPrice, cSum, cPay, each, gear, life, spent, left, keep,
    health, init, move, special, race, issues};
}
if (typeof module !== 'undefined') module.exports = {CLOTHES, work, blank, die, sc, RACES, ASSETS, FLAWS, SKILLS, POOL, WEAPONS, ARMOR, ATTR, ATTRNAME, CLASS, SCHOOLS, LEVELS, LIFE, MAGIC, BRANCHES};
