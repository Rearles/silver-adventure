// Everything the creator says to teach the rules: short, in our own words, with the page to read in the book.
// What the PDF is called, and the mark that other pages find it by.
const SHEET = {word: 'NPC', maker: 'NPC creator', key: 'AetherNPC'};
const GUIDE = {
  slots: ['Five parts of an NPC share one budget: race, attributes, skills, money and magic. Each gets a slot from 1 to 5, and the number is its price.', 'Spending more on one part leaves less for the rest. This is the biggest choice you make, and every later tab depends on it.', 'Answer the questions, pick a race, then share out what is left. A 3 in everything is a safe start.'],
  race: ['Who this NPC was born as. It moves some dice up or down and sets how fast they are.', 'The steps a race gives are free, on top of the dice you buy later. Its cost comes out of your build points.', 'Open a race to see what it would do to this NPC. If you picked one on Slots, check it and go on.'],
  qual: ['Assets are things that help this NPC. Flaws are things that get in their way.', 'Flaws pay for Assets. Any Flaw points left over buy extras later. If Assets cost more, attribute points pay the difference.', 'Pick up to five of each. Start with one or two Flaws you would enjoy playing, then choose Assets.'],
  attr: ['Eight dice for what this NPC is naturally like: four for the body, four for the mind.', 'Every roll uses one attribute and one skill. Toughness and Willpower also add up to health.', 'Spend every point. Raise the two or three dice this NPC will roll most, and keep the rest ordinary.'],
  magic: ['School points decide which kinds of magic this NPC knows. Spell points buy the spells.', 'A higher level in a school allows stronger spells and a better skill die. It can also give free skill points.', 'Choose one main school first, then its spells. Two schools are plenty for a Caster.'],
  skill: ['What this NPC has learned to do. The bigger the die, the better they are.', 'A skill die is added to an attribute die on every roll. With no skill, they roll the attribute alone.', 'Choose one d12 and two d10s, or four d10s, for what they are known for. Everything else is d8 or lower.'],
  res: ['Starting money, and what it has already bought: a lifestyle, gear and contacts.', 'Only a tenth can be kept as cash, and no single item can cost more than a third.', 'Pick a lifestyle, then what they carry every day, then the big things.'],
  done: ['The parts no rule decides: house, title, looks, silhouette and notes.', 'This is what your players will remember. All of it is yours to write.', 'Check the list below, fill in what you like, then add this NPC to a family tree or save the sheet.']
};

// The first questions only add quiet notes. Nothing is ever chosen or hidden because of them.
const DOES = {
  fight: ['Fight', 'a fighter'], talk: ['Persuade', 'a persuader'], sneak: ['Sneak', 'a sneak'], heal: ['Heal', 'a healer'], build: ['Build things', 'a builder'], cast: ['Cast spells', 'a spellcaster']
};
const CASTS = {none: ['No', 'no magic', [1, 2]], some: ['A little', 'a little magic', [3]], lots: ['A lot', 'a lot of magic', [4, 5]]};
const SUITS = {
  fight: {race: ['Minotaur', 'Orc', 'Dwarf'], attr: ['STR', 'TOU', 'QUI'], group: 'Combat', skill: ['Athletics'], school: ['Elementism']},
  talk: {race: ['Elf', 'Sasquatch'], attr: ['CHA', 'AWR'], group: 'Social', skill: ['Perception'], school: ['Sorcery']},
  sneak: {race: ['Goblin', 'Sprite'], attr: ['DEX', 'AWR'], group: 'Physical', skill: ['Deceit'], school: ['Sorcery']},
  heal: {race: ['Clockgeist', 'Dwarf'], attr: ['WIL', 'INT'], group: 'Technical', skill: ['Physiomancy'], school: ['Physiomancy']},
  build: {race: ['Gnome', 'Clockgeist'], attr: ['INT', 'DEX'], group: 'Technical', skill: ['Market'], school: ['Spellcraft']},
  cast: {race: ['Clockgeist', 'Sasquatch'], attr: ['WIL', 'INT'], group: 'Magic', skill: ['Perception'], school: ['Elementism', 'Spellcraft']}
};

const PRIMER = [
  ['A roll is two dice', 'The GM names one attribute and one skill. Roll both dice and add them. Reach the GM’s number and it works.', 42],
  ['Bigger dice are better', 'Attributes and skills are dice: d4, d6, d8, d10, d12. A d4 is weak, and a d12 is an experienced professional.', 26],
  ['A step is one die size', '+1 step turns a d6 into a d8. −1 step turns it into a d4. Past d12 another die is added: d12+d2.', 49],
  ['Build points buy slots', 'Most characters get 15 to share between race, attributes, skills, money and magic.', 17]
];

const WORDS = {
  step: ['Step', 'One die size. A step up from d8 is d10, and a step down is d6.', 49],
  drain: ['Drain', 'The harm a caster takes from casting a spell. Stronger spells drain more, and heavy armor adds to it.', 99],
  force: ['Force', 'How strong a spell is. Learning a spell costs its force in spell points.', 24],
  focus: ['Focus points', 'A small pool spent during play to add another die, or to get out of trouble.', 46],
  botch: ['Botch', 'Every die in a roll comes up 1. Something goes badly wrong.', 44],
  save: ['Save', 'A roll of two attributes and no skill, to resist or endure something.', 44],
  initiative: ['Initiative', 'The Quickness and Awareness dice, rolled together to see who acts first in a fight.', 27],
  health: ['Health', 'How much damage they can take. The Toughness and Willpower numbers added together.', 27],
  stun: ['Stun', 'Damage that knocks someone out instead of wounding them.', 69],
  ap: ['AP', 'Armor piercing. How well a weapon gets through armor.', 158]
};

const RACEWORDS = {
  Clockgeist: ['A living machine: brilliant, stubborn and slow to react', 'Inventors, scholars and mages', 'Sees into the spirit world up to 5 m away. Needs no air, and poison does nothing.', 'Does not heal by resting. Magic, Heal or Mechanics can mend them.'],
  Dwarf: ['Hardy and strong-willed, but slow on their feet', 'Guards, smiths and anyone hard to move', 'Sees heat in the dark, and sees well in dim light.', ''],
  Elf: ['Charming and quick, but easily hurt', 'Persuaders, duelists and performers', 'Sees well in dim light.', ''],
  Gnome: ['Clever with small things, but weak and distractible', 'Engineers, tinkers and forgers', '', ''],
  Goblin: ['Notices everything, but frail', 'Lookouts, spies and thieves', 'Sees well in dim light.', ''],
  Human: ['Ordinary in every way, with one bonus you choose', 'Anyone', 'One bonus: a step in any attribute, 4 skill points, or a free Asset at 2.', ''],
  Minotaur: ['Huge, tough and hard to sway', 'Bodyguards and soldiers', 'Sees heat in the dark. Horns do d6 damage.', ''],
  Orc: ['Strong and tireless, but blunt', 'Fighters and heavy workers', 'Sees heat in the dark.', ''],
  Sasquatch: ['Watchful, stubborn and surprisingly likeable, but clumsy', 'Scouts, trackers and guides', '', ''],
  Sprite: ['Tiny and nimble, and can fly, but very weak', 'Messengers and sneaks', 'Flies by rolling Athletics, with 2 extra steps.', '']
};

// [one line, in play, how low and high look]
const ATTRWORDS = {
  STR: ['Lifting, pushing and hitting hard', 'Breaking down doors, wrestling, carrying a friend, swinging something heavy.', 'A d4 struggles with anything heavy. A d12 is as strong as a professional soldier.', 23],
  DEX: ['Balance, aim and steady hands', 'Shooting, picking locks, sneaking, and keeping their footing.', 'A d4 trips and drops things. A d12 moves with a dancer’s ease.', 23],
  QUI: ['Reflexes and running. Part of initiative', 'Drawing first, dodging and chasing. Half of it is added to movement.', 'A d4 is slow to react. A d12 has a cat’s reflexes.', 23],
  TOU: ['Staying healthy and taking a hit. Part of health', 'Shrugging off injuries, poison, illness and strong drink.', 'A d4 is often ill and easily hurt. A d12 is never sick.', 23],
  INT: ['Working things out. Also gives knowledge and languages', 'Planning, designing and solving. Elementism usually rolls it too.', 'A d4 is lost with anything complicated. A d12 is a scholar.', 23],
  WIL: ['Holding firm under pressure. Part of health', 'Resisting fear, temptation and mind magic. Physiomancy usually rolls it too.', 'A d4 is easily led. A d12 almost never gives way.', 23],
  AWR: ['Noticing things and reading people. Part of initiative', 'Spotting an ambush, a lie or a forgery. Spellcraft usually rolls it too.', 'A d4 misses the obvious. A d12 is very hard to fool.', 23],
  CHA: ['Winning people over and being listened to', 'Persuading, charming, leading and performing. Sorcery usually rolls it too. Looks are separate.', 'A d4 is rude or easy to ignore. A d12 makes friends with almost anyone.', 23]
};

const SCHOOLWORDS = {Elementism: 'Fire, ice, lightning and raw force', Physiomancy: 'Healing, strengthening and cursing the body', Sorcery: 'Illusions, charm and control of the mind', Spellcraft: 'Moving, changing and finding things', Conjuration: 'Spirits and other worlds. Conjurers only'};

// [one line, in play, usual attribute, when another fits, that attribute, page]
const SKILLWORDS = {
  Deceit: ['Lying, disguises and forged papers', 'Raise it for spies, swindlers and anyone living a double life.', 'CHA', 'To forge a document', 'DEX', 50],
  'Handle Animal': ['Reading, training and commanding animals', 'Raise it for grooms, hunters and anyone who keeps beasts. It also covers treating sick animals.', 'CHA', 'To read an animal’s mood', 'AWR', 50],
  Interaction: ['Persuading, manners, gossip and leading', 'Talking someone round, minding your manners at court, hearing rumors, frightening people or leading them.', 'CHA', 'To frighten someone by size', 'STR', 50],
  Market: ['Judging prices, buying and selling', 'Raise it for merchants, fences and stewards. It also spots a fake.', 'CHA', 'To judge what something is worth', 'INT', 50],
  Acrobatics: ['Balance, jumping and slipping free', 'Crossing a rooftop, wriggling out of ropes, or landing where nobody expects.', 'DEX', 'To jump far', 'STR', 51],
  Athletics: ['Climbing, running and swimming', 'Raise it for soldiers, sailors and burglars. Anyone with wings also flies with it.', 'STR', 'To sprint', 'QUI', 51],
  Perception: ['Spotting, listening and searching', 'Useful for almost everyone. It notices the ambush, the hidden door and the lie.', 'AWR', 'To search a room with a method', 'INT', 51],
  Stealth: ['Hiding, moving quietly and sleight of hand', 'Following someone, hiding a weapon, or lifting a purse.', 'DEX', 'To choose the best hiding place', 'AWR', 51],
  Engineering: ['Designing ships, buildings and big machines', 'Raise it for architects, shipwrights and demolition experts. Small devices use Mechanics instead.', 'INT', 'To find the weak spot in a wall', 'AWR', 51],
  Heal: ['Treating wounds, poison and illness', 'Raise it for doctors, nurses and field medics. It covers first aid, medicine and surgery.', 'INT', 'To operate', 'DEX', 51],
  Mechanics: ['Building, fixing and taking apart devices', 'Repairing a gun, picking a lock, disarming a trap, or making do with scrap.', 'DEX', 'To work out how something is broken', 'INT', 51],
  Navigation: ['Finding the way by land, sea or air', 'Raise it for captains, pilots and explorers. It also reads and draws maps.', 'INT', 'To judge direction without tools', 'AWR', 52],
  Wilderness: ['Tracking, foraging and living outdoors', 'Raise it for hunters, scouts and guides.', 'AWR', 'To march through rough country', 'TOU', 52],
  Ride: ['Riding horses, camels and other animals', 'Raise it for cavalry, couriers and country gentry.', 'DEX', 'To calm a frightened mount', 'WIL', 52],
  Drive: ['Driving carts, coaches and steam vehicles', 'Raise it for coachmen and getaway drivers.', 'DEX', 'To swerve in time', 'QUI', 52],
  Helm: ['Steering boats and ships', 'Raise it for sailors, smugglers and naval officers.', 'DEX', 'To read the water ahead', 'AWR', 52],
  Pilot: ['Flying airships, balloons and brooms', 'Raise it for airship crews and anyone who travels by air.', 'DEX', 'To dodge in the air', 'QUI', 52],
  Axes: ['Axes and picks, swung hard', 'Raise it for woodcutters, miners and heavy fighters.', 'STR', 'To strike before they can', 'QUI', 53],
  Blades: ['Swords and daggers', 'Raise it for duelists, officers and assassins. The most common weapon a gentleman would know.', 'DEX', 'To swing a heavy sword', 'STR', 53],
  Clubs: ['Clubs, maces and hammers', 'Raise it for thugs, constables and armored fighters.', 'STR', 'To knock someone out quietly', 'DEX', 53],
  Grappling: ['Wrestling, pinning and throwing', 'Raise it for guards and brawlers. It can also take a weapon away.', 'STR', 'To trip or disarm', 'DEX', 53],
  'Lashing Weapons': ['Whips, chains and flails', 'Raise it for drovers and showmen. A whip can also trip someone or snatch a weapon.', 'DEX', 'To swing a flail', 'STR', 54],
  Polearms: ['Spears, bayonets and other long weapons', 'Raise it for soldiers and palace guards. They keep an enemy at a distance.', 'STR', 'To set a spear in time', 'QUI', 54],
  Unarmed: ['Fists, feet, horns and claws', 'Useful for anyone who may be caught without a weapon.', 'STR', 'To place a careful blow', 'DEX', 54],
  'Thrown Weapons': ['Knives, javelins, grenades and rocks', 'Raise it for knife throwers and grenadiers.', 'DEX', 'To throw a long way', 'STR', 54],
  'Projectile Weapons': ['Bows, crossbows, slings and blowguns', 'Raise it for hunters and anyone who needs to shoot without a bang.', 'DEX', 'To shoot in the dark', 'AWR', 54],
  Pistols: ['Shooting any one-handed gun', 'Raise it for duelists, guards and highway robbers.', 'DEX', 'In a quick draw', 'QUI', 54],
  Longarms: ['Muskets, rifles and blunderbusses', 'Raise it for soldiers, hunters and gamekeepers.', 'DEX', 'For a long, careful shot', 'INT', 55],
  'Heavy Weapons': ['Rockets, swivel guns and grenade launchers', 'Raise it for trained soldiers and airship gunners.', 'DEX', 'To hold a gun steady against its kick', 'STR', 55],
  Artillery: ['Cannons and mortars, fired by a crew', 'Raise it for gunners and officers of artillery.', 'INT', 'To see where the last shot fell', 'AWR', 55],
  Elementism: ['Casting Elementism spells', 'Fire, ice, lightning and raw force.', 'INT', '', '', 53],
  Physiomancy: ['Casting Physiomancy spells', 'Healing, strengthening and cursing the body.', 'WIL', '', '', 53],
  Sorcery: ['Casting Sorcery spells', 'Illusions, charm and control of the mind.', 'CHA', 'For spells that give orders', 'WIL', 53],
  Spellcraft: ['Casting Spellcraft spells', 'Moving, changing and finding things.', 'AWR', '', '', 53],
  Conjuration: ['Casting Conjuration spells', 'Calling, binding and banishing spirits.', 'WIL', '', '', 52]
};
const DICEWORDS = {2: 'a beginner', 4: 'a novice who manages simple tasks', 6: 'capable of simple work alone', 8: 'good enough to earn a living by', 10: 'respected locally for it', 12: 'an experienced professional'};

const QUALGROUPS = {
  assets: ['Fighting and health', 'People', 'Learning and skill', 'Luck and nerve', 'Magic and spirits'],
  flaws: ['Health and senses', 'Looks', 'People', 'Habits and temper', 'Trouble and luck', 'Learning and skill']
};
// name: [group, one line, what it does, when it comes up, what each rating means]. Ratings only where there are several.
const QUALWORDS = {
  // Assets
  Affinity: [4, 'Better with one school of magic', 'A bond with one plane makes its school easier. Shadow helps Sorcery, Light helps Physiomancy, Energy helps Elementism and Spirit helps Spellcraft. Needs a Magic slot of 3 or more.', 'Every time they learn or cast a spell from that school.', {4: 'Its spells cost 1 less to learn, with 1 less drain. The opposite school costs 1 more.', 8: 'The same benefit, and no penalty to the opposite school.'}],
  Ambidextrous: [0, 'No penalty with the off hand', 'Both hands work equally well.', 'Fighting with two weapons, or with the main hand hurt or full.'],
  Aptitude: [2, 'Starts above d12 in one skill', 'Their one d12 skill can start higher in its branches, such as Rapier under Blades.', 'Whenever they do what they are famous for.', {4: 'Branches of that skill can start at d12+d2.', 6: 'Branches can start at d12+d4, and focus points count double on them.'}],
  Attractive: [1, 'Good looks help them get their way', 'Being nice to look at helps whenever looks could matter.', 'Persuading, negotiating and flirting.', {2: '+2 steps on those rolls.', 4: '+2 steps, and focus points count double on them.'}],
  'Attuned to Nature': [4, 'At home among animals and wild places', '+2 steps wherever a feel for nature would help.', 'Handling animals and travelling in the wild.'],
  Bland: [1, 'Hard to describe, easy to forget', 'Anyone trying to describe them later has to roll Intelligence and Awareness against 20.', 'After a crime, or when someone asks who was there. It can’t be taken with the Memorable Flaw.'],
  Contortionist: [2, 'Bends in ways others can’t', '+2 steps whenever being very flexible helps.', 'Slipping out of ropes, or hiding in a small space.'],
  'Die Hard': [0, 'Stays on their feet when they should drop', 'At 0 health they stay awake, acting 1 step worse. If stun alone brings them down, they can roll Toughness and Willpower to stay up.', 'The end of a fight that is going badly.'],
  'Exceptional Attribute': [2, 'One attribute can go past the limit', 'One attribute can be bought one step higher than normal. You still pay for the step.', 'On the Attributes tab, where that die can reach d14, written d12+d2.'],
  'Good First Impression': [1, 'Wins over people they have just met', '+2 steps on social skills with anyone they have never met.', 'The first meeting only.'],
  'Good Name': [1, 'A reputation that opens doors', 'People have heard good things about them.', 'Asking for credit, an invitation or the benefit of the doubt.', {2: '+2 steps where their name helps.', 4: '+2 steps, and focus points count double.'}],
  Grit: [3, 'Hard to frighten', 'Keeps calm when others would run.', 'Threats, monsters and terrible odds.', {2: '+2 steps to resist fear and threats.', 4: 'Almost never shaken, except by drugs or magic.'}],
  'Gut Instinct': [3, 'Hunches that turn out right', 'They can ask the GM yes or no questions and get a true answer.', 'When the trail goes cold.', {2: '1 question a session.', 4: '2 questions a session.', 6: '3 questions a session.', 8: '4 questions a session.'}],
  'Hard-Hitter': [0, 'Bare fists do real damage', 'Unarmed blows cause bruising damage instead of stun.', 'Tavern brawls, or a fight without weapons.'],
  'High Pain Tolerance': [0, 'Shrugs off injury penalties', 'Keeps acting well while hurt.', 'Once they have taken enough damage to suffer penalties.', {4: 'Ignores 1 step of damage penalty.', 8: 'Ignores 2 steps of damage penalty.'}],
  'Highly Educated': [2, 'More knowledge, and can read', 'Schooling gives more knowledge points. Intelligence normally gives 5 for each point of the die.', 'On the Skills tab, and whenever book learning matters.', {2: 'Knowledge is Intelligence times 7. Reads and writes the native language free.', 4: 'Knowledge is Intelligence times 9, languages times 2. Reads and writes every language free.'}],
  'Home Turf': [1, 'Knows one place inside out', 'On home ground, +2 steps on social skills and +4 steps on knowledge.', 'Whenever the story goes to their patch of the world.', {2: 'A small place, such as a few streets.', 4: 'A larger place.', 6: 'A larger place still.', 8: 'The largest area the GM will allow.'}],
  'Improved Initiative': [0, 'Acts sooner in a fight', 'One more die is rolled for initiative.', 'The start of every fight.', {2: 'Adds a d2.', 4: 'Adds a d4.', 6: 'Adds a d6.', 8: 'Adds a d8.'}],
  Linguist: [2, 'Picks up languages easily', 'Twice as many language points. Focus points also count double when speaking.', 'On the Skills tab, and among foreigners.'],
  Lucky: [3, 'A second chance at some rolls', 'They can roll a skill again and keep the better result.', 'Whenever a roll really matters.', {2: 'Once a session.', 4: 'Twice a session.', 6: '3 times a session.', 8: '4 times a session.'}],
  'Magically Resistant': [4, 'Magic may fail on them', 'When a spell of the spirit world is cast on them, a d8 decides whether it works. Only for a Magic slot of 1 or 2.', 'When a mage targets them, helpful spells included.', {4: 'For a Mundane, the spell fails on an 8.', 8: 'For a Mundane, the spell fails on a 7 or 8.'}],
  'Natural Leader': [1, 'People follow them more readily', '+1 step to win people to their plan. Those who follow it get +1 step on Willpower rolls.', 'Leading a gang, a crew or a household.'],
  'Photographic Memory': [2, 'Remembers everything', 'Rolls to remember something succeed unless every die shows a 1.', 'Recalling a face, a map or a page.'],
  'Quick Healer': [0, 'Recovers in half the time', 'Half as long between healing rolls.', 'After a fight, if you want them back soon.'],
  Sociable: [1, 'Starts with more contacts', '500 sc of contacts for free.', 'On the Resources tab.', {4: '500 sc of free contacts.', 6: 'The same, further contacts cost a quarter less, and +1 step when talking to contacts.'}],
  'Spirit Affinity': [4, 'One kind of spirit likes them', 'Spirits of that kind start out friendly. +2 steps when dealing with one they have summoned.', 'Near rivers, forests, or wherever such spirits live.'],
  Tough: [0, 'Extra health', 'A little harder to kill.', 'Every time they are hurt.', {2: '1 more health.', 4: '2 more health.', 6: '3 more health.', 8: '4 more health.'}],
  // Flaws
  Addiction: [3, 'Needs something, and pays for it', 'They have to buy it every adventure or go without and suffer.', 'Whenever money is short or the supply runs out.', {2: '50 sc an adventure. Without it, −1 step on social skills.', 4: '100 sc. Without it, −2 steps social, −1 on Athletics and Perception.', 6: '200 sc, and −2 steps social even when paid. Without it, −4 social and −2 on everything else.'}],
  Allergy: [0, 'Something ordinary makes them ill', 'Name what sets it off.', 'Whenever it is nearby, or an enemy finds out.', {2: 'Either common and unpleasant, or rare and deadly.', 4: 'Both common and deadly.'}],
  Amorous: [3, 'Falls for people constantly', 'They roll Willpower when someone who attracts them comes by. If it fails, they have to try to charm them.', 'Parties, travel, and any attractive enemy.'],
  Amputee: [0, 'Has lost a limb', 'Anything that needs the missing limb is harder or impossible.', 'Fighting, climbing and running.', {2: 'A hand. No two-handed weapons, and −2 steps with work for two hands.', 4: 'An arm or a leg. Losing a leg also means slow movement and a crutch.', 6: 'Two limbs.'}],
  Antisocial: [2, 'Dislikes people, all of them', '−2 steps when dealing with people. Social skills and contacts cost double, and there is no free contact.', 'Every conversation.'],
  'Bad Name': [2, 'People think the worst of them', 'Deserved or not, their reputation arrives first.', 'Anyone who has heard of them.', {2: '−2 steps on social skills.', 4: '−3 steps, and focus points help half as much.'}],
  'Combat Paralysis': [3, 'Freezes when a fight begins', 'They can only react for up to 5 rounds. A Willpower roll shortens it, but never below 1 round.', 'The start of every fight.'],
  'Compulsive Liar': [3, 'Lies about everything', 'They roll Willpower to tell the truth.', 'Every honest answer they try to give.'],
  Crude: [2, 'No manners at all', '−2 steps on social skills in polite company.', 'Dinners, courts and drawing rooms.'],
  'Dull Sense': [0, 'One sense works badly', 'Choose sight, hearing, smell or touch. Glasses or an ear trumpet can help a little.', 'Noticing anything with that sense.', {2: '−2 steps with it.', 4: '−4 steps. Smell stops here, with none left.', 6: '−6 steps. Touch stops here.', 8: '−8 steps: blind or deaf.'}],
  'Easily Angered': [3, 'Quick to start a fight', 'They roll Willpower to let an insult pass.', 'Insults, shoving, or being hurt.', {2: 'Rolls Willpower twice and adds it.', 4: 'Rolls Willpower only once, and focus points help half as much.'}],
  'Easily Flustered': [3, 'Surprises throw them off', '−2 steps on attributes when startled.', 'Ambushes, betrayals and bad news.'],
  Egotistic: [3, 'Must be known for what they did', 'They roll Willpower and Charisma not to brag or leave a sign.', 'After any success, even a crime.'],
  Fastidious: [3, 'Can’t stand being dirty', 'Until they clean up, −1 step on Willpower and Awareness.', 'After fights, sewers and bad weather.'],
  Gremlins: [4, 'Machines break when they touch them', 'Clocks, locks and revolvers tend to go wrong in their hands. Clockgeists are safe.', 'Trains, guns and locked doors.'],
  Gullible: [2, 'Believes almost anything', '−3 steps on attributes when trying to spot a lie.', 'Every trick your players try.'],
  Hemophiliac: [0, 'Wounds keep bleeding', 'After a wound, they lose 1 health every round until someone treats it.', 'Every fight that draws blood.'],
  'Hero Worship': [2, 'One person can do no wrong', 'They want to impress that person and believe anything they say. There are no dice for this one.', 'Whenever that person asks for something.'],
  Hideous: [1, 'Looks get in the way with people', 'Their face or body puts people off.', 'First meetings, and anywhere looks count.', {2: '−2 steps on social skills where looks matter.', 4: '−4 steps on all of them, with no focus points.'}],
  Incompetent: [5, 'Hopeless at one skill', 'They can’t try that skill untrained, and can’t spend focus points on it.', 'Whenever that skill is needed.'],
  Infirm: [0, 'One part of the body is very weak', 'Strength, Toughness, Dexterity or Quickness is only a d2.', 'On the Attributes tab, and every roll with that die.'],
  Kleptomaniac: [3, 'Can’t stop stealing', 'They roll Willpower when something is easy to take.', 'Shops, parties and other people’s houses.'],
  Lightweight: [0, 'Drink, poison and illness hit hard', '−2 steps on attributes to resist them.', 'Taverns, poisoned cups and epidemics.'],
  Memorable: [1, 'Easy to recognize again', 'People remember this NPC’s face, voice or walk. Anyone trying to recognize them later gets +2 steps.', 'When they want to go unnoticed, or wear a disguise twice. It can’t be taken with the Bland Asset.'],
  Nemesis: [4, 'Someone is out to get them', 'An enemy keeps coming back, and killing them doesn’t end it.', 'More often as the rating rises.', {2: 'An ordinary enemy, about every fourth adventure.', 4: 'A real threat, about every third.', 6: 'Has people to send, about every second.', 8: 'Powerful, and there nearly every time.'}],
  'Not All There': [2, 'Sees the world differently', 'They say and do strange things.', 'Every conversation.', {2: 'Odd, but predictable to friends. −2 steps with people.', 4: 'Erratic, and speaks in riddles. −4 steps with people.'}],
  Overconfident: [3, 'Can’t refuse a dangerous challenge', 'They roll Willpower and Awareness to say no to an obvious danger.', 'Duels, dares and bad odds.'],
  Paranoid: [3, 'Sees enemies everywhere', 'The GM can make them roll Willpower and Awareness over something harmless. If it fails, they are shaken.', 'Several times a session at the higher ratings.', {2: 'Once a session. −1 step on Perception and Interaction when shaken.', 4: 'Twice a session, −2 steps.', 6: '3 times a session, −3 steps.', 8: '4 times a session, and those rolls fail.'}],
  'Personal Code': [3, 'Rules they will never break', 'Write the code in a few words.', 'Whenever the easy way would break it.', {2: 'It causes some trouble.', 4: 'It puts them in real danger regularly.'}],
  Phobia: [3, 'Afraid of something mostly harmless', 'Near it they roll Willpower, or do everything worse except run.', 'Whenever it appears, or an enemy brings it.', {2: 'Roll against 4, or −1 step.', 4: 'Roll against 8, or −2 steps.', 6: 'Roll against 12, or −3 steps.', 8: 'Roll against 16, or −4 steps.'}],
  Portly: [1, 'Slower and less athletic', '−2 steps on Athletics and 1 less movement. Clothes and armor cost a tenth more.', 'Chases, climbing and tailors.'],
  Prejudiced: [2, 'Dislikes a whole group of people', '−2 steps on social skills with them. In a fight, they go for them first unless a Willpower roll reaches 8.', 'Whenever one of them is in the room.'],
  'Radically Honest': [2, 'Tells the truth, always', 'They only lie in the worst trouble, and then at −2 steps on Deceit.', 'Secrets, flattery and awkward questions.'],
  Scrawny: [1, 'Weaker and less imposing', '−1 step on Athletics that needs strength, and on frightening people.', 'Climbing, wrestling and making threats.'],
  'Small For Your Size': [1, 'Slower, and carries less', '1 less movement, three quarters of the usual load, and −1 step where size helps.', 'Marches, crowds and making threats.'],
  Soft: [0, 'Any injury slows them down', 'Every time they are hurt, everything gets another step worse.', 'Every fight.'],
  'Spirit Bane': [4, 'One kind of spirit hates them', 'Spirits of that kind start out hostile. −2 steps when dealing with one they have summoned.', 'Near rivers, forests, or wherever such spirits live.'],
  Stingy: [3, 'Hates spending money', 'They roll Willpower twice to part with it. It is harder when the price is high.', 'Bribes, bills and buying a round.'],
  Uneducated: [5, 'No schooling', 'Knowledge is Intelligence times 4. They speak only their native language and can’t read or write.', 'On the Skills tab, and with every letter or sign.'],
  Unlucky: [4, 'Things go wrong for them', 'The GM can make them roll again and keep the worse result.', 'At the worst moment.', {2: 'Once a session.', 4: 'Twice a session.', 6: '3 times a session.', 8: '4 times a session.'}],
  Wanted: [4, 'The law is looking for them', 'Say what they did.', 'Guards, posters and border crossings.', {2: 'A small crime. Guards may not know their face.', 4: 'Serious. Sheriffs are looking for them.', 6: 'The law comes after them about every second adventure.', 8: 'Known in every country, with a huge reward.'}],
  'Weak-Minded': [2, 'Easy to persuade or trick', '−2 steps against persuasion, mind magic and lies.', 'Every smooth talker they meet.']
};

const LIFEWORDS = {
  Street: 'Sleeps outside and lives on what they find. −2 steps on social skills, and the constables may move them on.',
  Squatter: 'Lives in an empty building without permission. −1 step on social skills, with a small chance of jail.',
  Slumming: 'One rough room and plain food. It neither helps nor hurts them.',
  Average: 'A decent cottage or a good room. +1 step on social skills with guests at home.',
  Classy: 'Several rooms, good clothes and good food. +1 step on social skills in their home town, and +2 when they entertain at home.',
  Luxurious: 'Rich enough not to work. +2 steps on social skills in their home town, and +3 when they entertain at home.'
};
const CONTACTWORDS = 'People this NPC can turn to. Influence is how much pull they have, loyalty is how far they will go, and ability is how good they are.';
const MAGICWORDS = {1: 'no magic at all, and magic items that don’t work for them', 2: 'no spells, though simple magic items still work', 3: 'enough magic to be a Caster, the first level that can cast spells', 4: 'the training of a Mage', 5: 'the power of a Conjurer, who can call spirits'};
if (typeof module !== 'undefined') module.exports = {GUIDE, DOES, SUITS, PRIMER, WORDS, RACEWORDS, ATTRWORDS, SCHOOLWORDS, SKILLWORDS, DICEWORDS, QUALGROUPS, QUALWORDS, LIFEWORDS, MAGICWORDS};

// What each choice on Slots means, from 5 build points down to 1, so they can be compared before choosing.
const SLOTWORDS = {
  magic: ['Magic', '23 to 25', 'How closely this NPC is tied to the forces behind magic. It decides whether they can cast spells at all, how many they know, and how good they can become.', {
    5: ['Conjurer', 'The rarest and strongest of casters, with great talent and a lifetime of study behind them. 35 spell points for spells and 14 school points for the schools they come from. Only Conjurers can use Conjuration, and they must know something of all five schools.'],
    4: ['Mage', 'What most people picture as a wizard: born with a gift, trained to use it, and living from it. 25 spell points and 7 school points. They can become a Master of one school. Conjuration stays closed to them.'],
    3: ['Caster', 'Knows a little magic, and usually has another trade that it helps with, such as a healer, a craftsman or a village witch. 15 spell points and 3 school points. Conjuration stays closed to them.'],
    2: ['Mundane', 'An ordinary person without magic. No spells and no schools. Magic items work for them if they only have to be used the ordinary way: swing a flaming sword, drink a potion, smash a spell tile. A wand, a staff or a ring that has to be woken up does nothing in their hands.'],
    1: ['Null', 'Someone whose tie to magic is broken. No spells and no schools, and even simple magic items don’t work for them. When someone casts a spell of the spirit world on them, it goes wrong half the time: it can do harm instead of good, do nothing, or strike back at the caster.']}],
  attr: ['Attributes', '18, 22', 'Points to buy the eight attribute dice, such as Strength and Charisma. A die costs its own size, so a d8 costs 8. These dice are used in nearly every roll, and they also set health and speed.', {
    5: ['68 points', 'Good at everything by nature. Enough for two d10 and six d8.'], 4: ['62 points', 'Strong all around. Enough for seven d8 and one d6.'], 3: ['56 points', 'The middle. Enough for four d8 and four d6.'], 2: ['52 points', 'Has to choose. Enough for two d8 and six d6.'], 1: ['48 points', 'Nothing special by nature. Enough for d6 in everything, or one good die paid for by weak ones.']}],
  skill: ['Skills', '18, 26', 'Points to buy skill dice, such as Blades or Stealth. A die costs its own size here too. The skill die is rolled beside the attribute die, so skills are what the NPC has learned to do well.', {
    5: ['72 points', 'Has learned a great deal. Enough for nine skills at d8.'], 4: ['64 points', 'An expert with something to spare. Enough for eight skills at d8.'], 3: ['56 points', 'The middle. Enough for seven skills at d8.'], 2: ['48 points', 'Knows their trade and not much else. Enough for six skills at d8.'], 1: ['40 points', 'Barely trained. Enough for five skills at d8.']}],
  res: ['Resources', '18, 27', 'The money they start with, in schillings (sc). It pays for how they live, for everything they own and for the people they know. No single thing may cost more than a third of it.', {
    5: ['100,000 sc', 'A fortune. They can live in luxury for 10,000 sc and still own a steam carriage or a flying broomstick.'], 4: ['50,000 sc', 'Wealthy. Enough for a life of luxury, or for a cuirass and a clockwork curricle.'], 3: ['20,000 sc', 'Well off. A classy life for 1,000 sc, a good horse, fine clothes, weapons and armor.'], 2: ['5,000 sc', 'Gets by. An average life for 500 sc, a horse, a gun and an armored coat.'], 1: ['1,000 sc', 'Little to their name. A rough room for 100 sc, plain clothes, a musket and a few tools.']}]
};
