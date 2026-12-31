// The reminders: one text for the tooltip, the panel and the page "Age of Aether terms", so they can't drift apart.
// [name, how it is written, reminder, the part that explains it, page]
/* The spells' texts already speak about the NPC. The players' page has its own version of this. */
const spellText = (f, k) => f[k];
const CORE = [
  ["Step", /[+−]\d+ steps?|\bsteps?\b/g, "One size of die. +1 step turns a d8 into a d10, −1 step turns it into a d6. Past d12, a second die starts at d2.", "steps", "45"],
  ["Check", /\b[Cc]hecks?\b/g, "Their skill die and an attribute die, added together. The GM names the pair.", "checks", "42"],
  ["Threshold", /\b[Tt]hresholds?\b/g, "The number that the dice must reach together. The GM sets it.", "checks", "42, 224"],
  ["Unskilled check, Untrained", /[Uu]nskilled checks?|\b[Uu]ntrained\b/g, "They don’t have the skill, so they roll the attribute die alone.", "checks", "42"],
  ["Save", /\bsaves?\b(?! as)/g, "Two attribute dice and no skill, to resist or endure something. Sometimes the same attribute twice.", "checks", "44"],
  ["Opposed Check", /Opposed Checks?/g, "Both sides roll, and the higher one wins. Players win ties against the GM. Dice don’t explode.", "", "42"],
  ["Extended Check", /Extended Checks?/g, "A long task. Their rolls add up until they reach a high threshold. Each roll after the first costs their skill die 1 more step.", "", "43"],
  ["Explode", /\b[Ee]xplod(?:e|ing)\b/g, "If the threshold is higher than their dice can reach, a die that shows its highest number is rolled again and added.", "checks", "42"],
  ["Critical success, critical failure", /[Cc]ritical (?:success|failure)/g, "10 or more over the threshold, or 10 or more under it.", "checks", "44"],
  ["Botch", /\b[Bb]otch\b/g, "Every die they rolled shows a 1. It goes wrong, whatever the threshold was.", "checks", "44"],
  ["Focus points", /[Ff]ocus points?/g, "Usually 6 for each adventure. Before a roll they add a die: 1 point is a d2, 2 a d4, 3 a d6. After it, each adds 1.", "checks", "45, 46"],
  ["Build Points", /Build Points?/g, "The points you share between their five slots. A player character has 15, and an NPC may have more or fewer.", "slots", "17"],
  ["Slot", /(?<!spell )\b[Ss]lots?\b/g, "A number from 1 to 5 for Race, Magic, Attributes, Skills or Resources. It is the price in Build Points, and says how much they get.", "slots", "17, 18"],
  ["Quality", /Qualit(?:y|ies)/g, "The shared name for Assets and Flaws.", "qual", "22, 55"],
  ["Asset", /\bAssets?\b/g, "A helpful Quality. It costs as many points as its rating.", "qual", "22, 55"],
  ["Flaw", /\bFlaws?\b/g, "A Quality that makes life harder. It gives them as many points as its rating.", "qual", "22, 58"],
  ["Rating", /\bratings?\b/g, "What an Asset costs or a Flaw gives, in points. A contact’s ratings go from 1 to 4.", "qual", "22, 194"],
  ["Attribute Points", /Attribute Points?/g, "What you buy their eight attribute dice with. A die costs its own size: 8 points for a d8.", "attr", "22"],
  ["Active Skill Points", /Active Skill Points?/g, "What you buy their skill dice with. A die costs its own size: 8 points for a d8.", "skill", "26"],
  ["Attribute", /\b[Aa]ttributes?\b/g, "One of eight dice that every character has: STR, TOU, DEX, QUI, INT, WIL, AWR and CHA.", "attr", "22"],
  ["Branch", /\b[Bb]ranch(?:es)?\b/g, "A part of a skill. Their die counts for all of its branches up to d12. Past d12, one branch is raised by itself.", "skill", "26, 49"],
  ["Health", /\bHealth\b/g, "The damage they can take. The sizes of their Toughness and Willpower dice, added.", "attr", "26, 27"],
  ["Initiative", /\bInitiative\b/g, "The roll for who acts first in a fight: Quickness and Awareness.", "attr", "27, 82"],
  ["Movement Speed", /Movement Speed|\bMovement\b/g, "How far they move in one action. Their race’s number and half their Quickness, in meters.", "attr", "19, 85"],
  ["Low-Light Vision", /Low-Light Vision/g, "They see well in dim light. In pitch darkness they are still blind.", "race", "19"],
  ["Infrared Vision", /Infrared Vision/g, "They see heat, so darkness hinders them less.", "race", "19"],
  ["Astral Vision", /Astral Vision/g, "They can see into the Astral Dimension, up to the distance given.", "race", "19"],
  ["Conjurer", /\bConjurers?\b/g, "Magic slot 5. The strongest spellcaster, and the only one who can learn Conjuration.", "slots", "24"],
  ["Mage", /\bMages?\b/g, "Magic slot 4. A full spellcaster, who can become Master of one school.", "slots", "24"],
  ["Caster", /\bCasters?\b/g, "Magic slot 3. The least powerful spellcaster, often beside another trade.", "slots", "24"],
  ["Mundane", /\bMundane\b/g, "Magic slot 2. No Spell Points. Magic items work only if they don’t have to activate them.", "slots", "24"],
  ["Null", /\bNull\b/g, "Magic slot 1. No spells, and no magic items. Dual and astral spells cast on them can fail or rebound, most healing included.", "slots", "24"],
  ["Spell Points", /Spell Points?/g, "What their spells are bought with. A spell costs its force.", "magic", "24"],
  ["School Mastery Points", /School Mastery Points?/g, "What you pay for their access to a school of magic: 1 for Adept, 2 for Practitioner, 4 for Master.", "magic", "24, 25"],
  ["School", /\bschools?\b/g, "One of the five kinds of magic: Elementism, Physiomancy, Sorcery, Spellcraft and Conjuration. Each has a skill of the same name.", "magic", "25"],
  ["Forbidden", /\bForbidden\b/g, "They haven’t learned this school. No spells from it, and not its skill.", "magic", "25"],
  ["Adept", /\bAdept\b/g, "The first level of a school. Spells up to force 3, and its skill up to d6.", "magic", "25"],
  ["Practitioner", /\bPractitioner\b/g, "The second level of a school. Spells up to force 6, and its skill up to d12.", "magic", "25"],
  ["Master", /(?<!Game )\bMaster\b(?! Approval)/g, "The highest level of a school. Spells of any force.", "magic", "25"],
  ["Force", /\bForce\b(?! of personality)|\bforces?\b(?! of personality)(?<!raw force)/g, "How strong a spell is. It is also what the spell costs to learn, and what it adds to their drain.", "magic", "24, 99"],
  ["Drain", /\b[Dd]rain\b/g, "The forces of the spells they have cast, added up. Their casting check must beat it, or they take stun damage equal to the spell’s force. It falls with rest.", "magic", "99"],
  ["Overcasting", /[Oo]vercasting/g, "Casting above force 6. They take stun damage even if their check beats their drain.", "magic", "99"],
  ["Knowledge Skill", /Knowledge Skills?(?: Points?)?/g, "Knowing about a subject that you name. They get 5 points for each point of their Intelligence die.", "skill", "26"],
  ["Language Skill", /Language Skills?(?: Points?)?/g, "How well they speak a language. They get as many points as their Intelligence die.", "skill", "26"],
  ["Literacy", /\b[Ll]iteracy\b|\bliterate\b/g, "Reading and writing a language. It costs 2 Language Skill Points for each one.", "skill", "26"],
  ["Proficiency", /\b(?:Beginner|Novice|Competent|Proficient|Professional|Veteran)\b/g, "The book’s word for how good a die is, from Untrained up to Apex. d8 is Proficient, d12 is Veteran.", "skill", "49"],
  ["Schilling (sc)", /\bschillings?\b|\bsc\b/g, "The silver coin that prices are counted in. Ten kopecks (kp) make one.", "res", "136"],
  ["Lifestyle", /\bLifestyles?\b/g, "Their home, food and clothes. A high or low one puts steps on their social skills.", "res", "141"],
  ["Savings Bonus", /Savings Bonus/g, "Steps on the Market check for paying from their savings. Only a Classy or Luxurious Lifestyle has savings.", "res", "27, 141"],
  ["Contact", /\b[Cc]ontacts?\b/g, "Somebody in the story who helps them when asked, played by the GM.", "res", "194"],
  ["Influence", /\bInfluence\b/g, "How powerful and well-connected a contact is.", "res", "194"],
  ["Loyalty", /\bLoyalty\b/g, "How much a contact likes this NPC, and how far the contact will go for them.", "res", "195"],
  ["Ability", /\bAbility\b/g, "How good a contact is at their trade.", "res", "195"],
  ["AP", /\bAP\b/g, "Armor piercing. This number is taken off the target’s armor roll.", "res", "87"],
  ["Armor", /\b[Aa]rmor\b/g, "It doesn’t make them harder to hit. They roll its die when they are hit, and take that off the damage.", "res", "86"],
  ["Conceal", /\bConceal\b/g, "Steps on their Stealth die when they hide this thing under their clothes.", "res", "163"],
  ["Defense", /\bdefense\b/g, "What an attack must beat. Everyone rolls a d6 with an attribute that the GM names. No skill is needed.", "skill", "85, 86"],
  ["Exceptional attack die", /[Ee]xceptional attack die/g, "Extra damage for a good hit. Take how far they beat the defense, and round it down to an even number: 5 over is a d4.", "", "85"],
  ["Stun damage", /[Ss]tun(?: damage)?\b/g, "Bruises and exhaustion. It heals quickly with rest.", "", "94"],
  ["Wound damage", /[Ww]ounds?(?: damage)?\b/g, "Cuts, gunshots and broken bones. They heal slowly.", "", "94"],
  ["Aptitude", /\bAptitude\b/g, "An Asset. It lets them raise branches of their best skill past d12 now.", "qual", "56"],
  ["Savings", /\bsavings\b/g, "Money put aside. Once an adventure, they may try to pay from it with a Market check. Only a Classy or Luxurious Lifestyle has savings.", "res", "141"],
  ["Dual, astral and physical spells", /\b(?:[Dd]ual|[Aa]stral|[Pp]hysical)(?: and astral)? spells?\b/g, "Where a spell exists. Physical spells affect things of the physical world, astral spells affect essences and beings of the Astral Dimension, and dual spells exist in both.", "magic", "102"]
];
// Names from the book's lists, taken from the words this page already uses for them.
const named = (l, part, page, say) => l.map(([k, x]) => [k, new RegExp('\\b' + k.replace(/[\\^$.*+?()[\]{}|-]/g, '\\$&') + '\\b', 'g'), say(k, x), part, page(x, k)]);
const TERMS = [...CORE,
  ...Object.entries(ATTRWORDS).map(([a, x]) => [ATTRNAME[a], new RegExp(`\\b${ATTRNAME[a]}\\b|\\b${a}\\b`, 'g'), `${x[0]}. Rolled for ${x[1]}. ${a} on the sheet.`, 'attr', '22, 23']),
  ...named(Object.entries(SCHOOLWORDS), 'magic', () => '25', (k, x) => `A school of magic, and the skill that casts it. ${x[0]}.`),
  ...named(Object.entries(SKILLWORDS).filter(([k]) => !SCHOOLWORDS[k]), 'skill', x => String(x[5]), (k, x) => `A skill. ${x[0]}.`),
  ...named(Object.entries(RACEWORDS), 'race', (x, k) => String(RACES[k].p), (k, x) => `A race. ${x[0]}.`)
];
// Assets, Flaws and spells are often everyday words, such as Tough or Heal, so they are only marked where the page says so.
const LISTED = {};
for (const [l, t] of [[ASSETS, 'An Asset'], [FLAWS, 'A Flaw']]) for (const q of l) LISTED[q[0]] = [q[0], null, `${t}. ${QUALWORDS[q[0]][1]}. ${QUALWORDS[q[0]][2]}`, 'qual', String(q[2])];
for (const f of SPELLS) for (const v of f.v) LISTED[v.n] = [v.n, null, `A spell of ${CLASS[f.c]}, force ${v.f}. ${spellText(f, 'line')}.`, 'magic', String(f.p)];
const byName = n => TERMS.find(t => t[0] === n) || LISTED[n];

const EXAMPLES = {
  Step: 'Stealth d8 with +2 steps is rolled as a d12. With −2 steps it is a d4.',
  Check: 'To shoot at a target, they might roll Pistols d10 and Dexterity d8, and add them.',
  Threshold: 'The book’s example is a house lock that a thief with Mechanics d6 should manage: a threshold of 6.',
  Drain: 'They cast a spell of force 2, then one of force 1. Their drain is now 3, and the next casting check must beat 3.',
  Slot: 'Magic at 3 costs 3 of their Build Points and makes them a Caster.',
  AP: 'The armor rolls 5 against a weapon with AP 2. It stops 3.',
  Armor: 'A Buff Coat rolls d2 each time they are hit. On a 2, they take 2 less damage.',
  Conceal: 'With Conceal +2, a Stealth of d8 is rolled as a d12 to hide it.',
  'Focus points': 'They spend 2 before a roll. They roll a d4 more, and it can’t show less than 2.',
  Explode: 'Their dice reach 16 and the threshold is 20. A d8 that shows 8 is rolled again, and both numbers count.',
  Save: 'Against poison, they might roll their Toughness die twice.',
  'Exceptional attack die': 'They beat the defense by 5. That is a d4 more damage.',
  Force: 'A spell of force 3 costs 3 Spell Points to learn, and adds 3 to their drain each time they cast it.',
  'Attribute Points': 'Raising a die from d6 to d8 costs 2 points.',
  'Active Skill Points': 'A new skill at d6 costs 6 points. Raising it to d8 costs 2 more.',
  Branch: 'Diplomacy and Etiquette are branches of Interaction.',
  Contact: 'A clerk who owes them a favor, or a smith who gives them a good price.'
};
// What a term means for the character on the page. b is what was chosen, w what follows from it.
const half = n => Math.floor(n / 2);
const FORYOU = {
  'Build Points': (b, w) => `${w.bpUsed} of ${b.bp} are given out.`,
  Slot: (b, w) => `Race ${w.S.race || 'not chosen'}, Magic ${w.S.magic}, Attributes ${w.S.attr}, Skills ${w.S.skill}, Resources ${w.S.res}.`,
  'Attribute Points': (b, w) => `${w.aUsed} of ${w.aHave} are spent.`, 'Active Skill Points': (b, w) => `${w.sUsed} of ${w.sHave} are spent.`,
  'Spell Points': (b, w) => w.spHave ? `${w.spUsed} of ${w.spHave} are spent.` : 'They have none.', 'School Mastery Points': (b, w) => w.mHave ? `${w.mUsed} of ${w.mHave} are spent.` : 'They have none.',
  Health: (b, w) => `${w.attr.TOU.val} + ${w.attr.WIL.val}${w.health - w.attr.TOU.val - w.attr.WIL.val ? ` + ${w.health - w.attr.TOU.val - w.attr.WIL.val} for Tough` : ''} = ${w.health}.`,
  Initiative: (b, w) => w.init + '.', 'Movement Speed': (b, w) => w.race ? `${w.move} m.` : 'They need a race first.',
  'Knowledge Skill': (b, w) => `${w.kHave} Knowledge Skill Points, and ${w.kUsed} of them are spent.`, 'Language Skill': (b, w) => `${w.lHave} Language Skill Points, and ${w.lUsed} of them are spent.`,
  Drain: (b, w) => { const s = SCHOOLS.filter(s => w.skills[s].val).sort((x, y) => w.skills[y].val - w.skills[x].val)[0]; return s ? `with ${s} they roll ${pair(w, s, SCHOOLWORDS[s][1])}, and that must beat their drain.` : ''; },
  Defense: (b, w) => `d6 + ${die(w.attr.QUI.val)} with Quickness, or d6 + ${die(w.attr.DEX.val)} with Dexterity.`,
  Lifestyle: b => b.life ? b.life + '.' : 'not chosen yet.', 'Savings Bonus': (b, w) => `${stepsOf(POOL.save[w.S.res])}${b.life === 'Classy' || b.life === 'Luxurious' ? '' : ', but their Lifestyle has no savings'}.`,
  'Schilling (sc)': (b, w) => `they start with ${sc(w.cash)}.`, 'Unskilled check, Untrained': (b, w) => 'any skill they don’t have.',
  ...Object.fromEntries(['Null', 'Mundane', 'Caster', 'Mage', 'Conjurer'].map((n, i) => [n, (b, w) => w.S.magic === i + 1 ? 'this is what they are.' : ''])),
  ...Object.fromEntries(ATTR.map(a => [ATTRNAME[a], (b, w) => die(w.attr[a].val) + '.'])),
  ...Object.fromEntries(Object.keys(SKILLWORDS).map(s => [s, (b, w) => w.skills[s].val ? `${die(w.skills[s].val)}. Usually rolled with ${ATTRNAME[SKILLWORDS[s][2]]}: ${pair(w, s, SKILLWORDS[s][2])}.` : 'they don’t have this skill.']))
};
const pair = (w, s, a) => (w.skills[s].val ? die(w.skills[s].val) + ' + ' : '') + die(w.attr[a].val);
const stepsOf = n => n ? `${n > 0 ? '+' : '−'}${Math.abs(n)} step${Math.abs(n) === 1 ? '' : 's'}` : '0 steps';
if (typeof module !== 'undefined') module.exports = {TERMS, CORE, LISTED, EXAMPLES, FORYOU};
