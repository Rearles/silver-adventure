// Everything this page says to teach what is particular to Age of Aether: our own words, with the page to read.
// Names are always the rulebook's. Plain words may describe a name, but never replace it.
// What the PDF is called, the mark other pages find it by, and headings that follow the book's sheet.
const SHEET = {word: 'Character', maker: 'Character Creator', key: 'AetherCharacter', names: {Skills: 'Active Skills', Knowledge: 'Knowledge Skills', Languages: 'Language Skills', Gear: 'Equipment', Money: 'Wealth', Notes: 'Backstory'}};

// The nine parts, in the book's order (p. 17). [key, name, heading, page, in Age of Aether, what to do]
const PARTS = [
  ['slots', 'Slots', 'Select your Slots', '17 and 18', 'There are no classes. You share <b>{bp} Build Points</b> between five <b>Slots</b>: Race, Magic, Attributes, Skills and Resources. The number of a slot is also its price.', 'Give each slot a 1 to 5 until {bp} points are spent.{twos} Nothing is final: you can come back and change any slot.'],
  ['race', 'Race', 'Choose your Race', '18 to 21', 'A race moves your dice by <b>steps</b>, free and on top of what you buy. It can take an attribute past d12.', '{race}'],
  ['qual', 'Qualities', 'Select your Qualities', '22, and the lists on 55 to 64', '<b>Assets</b> and <b>Flaws</b> are Qualities, and each has a rating. Assets cost points and Flaws give them back. If your Assets cost more than your Flaws give, the difference comes out of your <b>Attribute Points</b>.', 'Take up to 5 of each. They may differ by at most 6 points. You can also take none.'],
  ['attr', 'Attributes', 'Assign your Attributes', '22 and 23', 'An attribute <b>is</b> a die. There is no score with a bonus beside it. A die costs its own size in Attribute Points, and steps from your race come free on top.', 'You begin with the lowest die allowed in each, already paid for. Share out the rest until 0 is left. You can buy up to d12.'],
  ['magic', 'Magic', 'Manage your Magic', '23 to 25', 'No spell slots and no memorizing. You cast any spell you know, as often as you dare. What holds you back is <b>drain</b>: the forces of all the spells you have cast, added up. Your casting check must beat it, or the spell still goes off but you take stun damage equal to its force. What you can learn depends on how far you have mastered its <b>school</b>.', 'Spend {mast} School Mastery {mastpoints} on schools and {spell} Spell Points on spells.'],
  ['skill', 'Skills', 'Select your Skills', '25 and 26', 'A skill <b>is</b> a die too, at the same price as an attribute. Every skill has <b>branches</b>. A skill goes up to d12. Past d12 you raise one branch at a time, during the game, or now with the Aptitude Asset.', 'Choose <b>one d12 and two d10s</b>, or <b>four d10s</b>. Everything else is d8 or lower.'],
  ['res', 'Resources', 'Spend your Resources', '26 and 27', 'You begin with money instead of a starting kit{most}. You also choose a <b>Lifestyle</b>, and some contacts are free.', '{spend} No single thing may cost more than a third of what you start with.'],
  ['done', 'Finishing Touches', 'Finishing Touches', '27', 'Your Qualities are meant to show in your backstory, and your GM uses the backstory to bring your character into the story.', 'Give your character a name. Everything else is up to you, now or later.'],
  ['send', 'GM Approval', 'Game Master Approval', '27', '', '']
];

// The book's own roles (p. 27). They only add small marks. Nothing is chosen or hidden because of them.
const ROLES = {
  'Melee fighter': {attr: ['STR', 'TOU', 'QUI'], skill: ['Axes', 'Blades', 'Clubs', 'Grappling', 'Lashing Weapons', 'Polearms', 'Unarmed', 'Athletics'], school: [], slot: {}, race: ['Minotaur', 'Orc', 'Dwarf']},
  'Combat mage': {attr: ['INT', 'WIL'], skill: ['Elementism'], school: ['Elementism'], slot: {magic: [4, 5]}, race: ['Clockgeist', 'Gnome']},
  'Jack-of-all-trades': {attr: [], skill: [], school: [], slot: {skill: [4, 5]}, race: ['Human']},
  Sneak: {attr: ['DEX', 'AWR'], skill: ['Stealth', 'Acrobatics', 'Mechanics'], school: [], slot: {}, race: ['Goblin', 'Sprite']},
  Healer: {attr: ['WIL', 'INT'], skill: ['Heal', 'Physiomancy'], school: ['Physiomancy'], slot: {}, race: ['Clockgeist', 'Dwarf']},
  Gunfighter: {attr: ['DEX', 'AWR'], skill: ['Pistols', 'Longarms', 'Perception'], school: [], slot: {}, race: ['Elf', 'Goblin']},
  Face: {attr: ['CHA', 'AWR'], skill: ['Interaction', 'Deceit', 'Market', 'Perception', 'Sorcery'], school: ['Sorcery'], slot: {}, race: ['Elf', 'Sasquatch']},
  Leader: {attr: ['CHA', 'WIL'], skill: ['Interaction', 'Perception'], school: [], slot: {}, race: ['Sasquatch', 'Elf']}
};

// What each number buys: from 5 down to 1.
const SLOTWORDS = {
  race: ['Race', 'What each slot can buy. You choose the race itself under 2. Race.', '18'],
  magic: ['Magic', 'Your tie to magic. Each slot has a name of its own.', '18, 23 and 24'],
  attr: ['Attributes', 'Attribute Points for your eight attributes. A die costs its own size, so a d8 costs 8. An attribute is in almost every roll.', '18 and 22'],
  skill: ['Skills', 'Active Skill Points, at the same price. The skill die is the second die of a check.', '18 and 26'],
  res: ['Resources', 'Your starting money in schillings (sc), and your Savings Bonus.', '18 and 27']
};
const MAGICSLOT = {
  5: '35 Spell Points and 14 School Mastery Points. The only one who can learn Conjuration, the school of spirits. You must know all five schools, at least at Adept.',
  4: '25 Spell Points and 7 School Mastery Points. You can become Master of one school.',
  3: '15 Spell Points and 3 School Mastery Points. Magic beside another trade, for a healer, a craftsman or someone self-taught.',
  2: 'No Spell Points. Magic items that work by themselves are fine, such as a potion or a flaming sword. Items that must be activated, such as a wand, do nothing for you.',
  1: 'No spells, and no magic item works for you. Dual and astral spells cast on you can fail or rebound on their caster, <b>most healing included</b>. Physical spells affect you as they do anyone.'
};
const SLOTEG = {
  attr: {5: 'enough for two d10 and six d8.', 4: 'enough for seven d8 and one d6.', 3: 'enough for four d8 and four d6.', 2: 'enough for two d8 and six d6.', 1: 'enough for a d6 in everything.'},
  skill: {5: 'for example one skill at d12, two at d10 and five at d8.', 4: 'for example one skill at d12, two at d10 and four at d8.', 3: 'for example one skill at d12, two at d10 and three at d8.', 2: 'for example one skill at d12, two at d10 and two at d8.', 1: 'for example one skill at d12, two at d10 and one at d8.'},
  res: {5: 'enough for a Luxurious Lifestyle and a Flying Broomstick. Savings Bonus +3 steps.', 4: 'enough for a Luxurious Lifestyle or a Cuirass. Savings Bonus +2 steps.', 3: 'enough for a Classy Lifestyle, a good horse, weapons and armor. Savings Bonus +1 step.', 2: 'a Belt Pistol costs 40 sc, a Buff Coat 500 and a Racing Horse 1,000. Savings Bonus 0 steps.', 1: 'enough for a rough room, plain clothes, a Musket and a few tools. Savings Bonus −2 steps.'}
};

// [described as, what else comes with it, how to picture them]
const RACEWORDS = {
  Clockgeist: ['A living machine: brilliant, stubborn and slow to react', ['Astral Vision', 'Up to 5 m.'], 'You need no air, and poison does nothing to you. <b>You don’t heal by resting.</b> Magic, or a repair with Heal or Mechanics, has to mend you.'],
  Dwarf: ['Hardy and strong-willed, but slow on their feet', ['Infrared Vision and Low-Light Vision', 'Darkness and dim light hinder you less.'], ''],
  Elf: ['Charming and quick, but easily hurt', ['Low-Light Vision', 'You see well in dim light, but not in total darkness.'], 'Tall, slender and pointy-eared. Elves live for several centuries.'],
  Gnome: ['Clever with small things, but weak and distractible', null, ''],
  Goblin: ['Notices everything, but frail', ['Low-Light Vision', 'You see well in dim light, but not in total darkness.'], ''],
  Human: ['Ordinary in every way, with one bonus you choose', ['A bonus of your choice', '+1 step in one attribute, 4 Active Skill Points, or an Asset with a rating of 2.'], ''],
  Minotaur: ['Huge, tough and hard to sway', ['Infrared Vision', 'You see heat, so darkness hinders you less.'], 'Your horns do d6 damage, and they are real wounds.'],
  Orc: ['Strong and tireless, but blunt', ['Infrared Vision', 'You see heat, so darkness hinders you less.'], ''],
  Sasquatch: ['Watchful, stubborn and surprisingly likeable, but clumsy', null, ''],
  Sprite: ['Tiny and nimble, and can fly, but very weak', ['Wings', 'You fly by rolling Athletics, with 2 steps extra.'], '']
};

// [described as, rolled for, what a step more or less does]
const ATTRWORDS = {
  STR: ['Lifting, breaking and heavy weapons', 'forcing doors, wrestling, and most melee weapons', 'Climbing, wrestling and swinging heavy weapons.'],
  TOU: ['Endurance. Half of Health', 'saves against poison, illness, drink and exhaustion', 'Your Health, and saves against poison and exhaustion.'],
  DEX: ['Aim, balance and steady hands', 'shooting, sneaking, picking locks and most fine work', 'Pistols, Stealth, Blades and most fine work.'],
  QUI: ['Reflexes. Half of Initiative, and Movement Speed', 'dodging, drawing first and chasing', 'Half of your Initiative, and your Movement Speed.'],
  INT: ['Reasoning. Usual for Elementism. Sets your Knowledge and Language Skill Points', 'planning, designing and solving', 'Your Knowledge and Language Skill Points. Elementism usually rolls it too.'],
  WIL: ['Resolve. Half of Health. Usual for Physiomancy', 'saves against fear, temptation and mind magic', 'Your Health, and saves against fear and mind magic. Physiomancy usually rolls it too.'],
  AWR: ['Noticing things and insight. Half of Initiative. Usual for Spellcraft', 'noticing an ambush, a lie or a forgery', 'Half of your Initiative, and noticing things. Spellcraft usually rolls it too.'],
  CHA: ['Force of personality, not looks. Usual for Sorcery', 'persuading, leading and performing', 'Persuading, performing and leading. Sorcery usually rolls it too.']
};

// [described as, usual attribute]
const SCHOOLWORDS = {
  Elementism: ['Fire, ice, lightning and raw force', 'INT'], Physiomancy: ['Healing, augmentations and curses', 'WIL'], Sorcery: ['Illusions, charms and compulsions', 'CHA'],
  Spellcraft: ['Moving, changing and finding things', 'AWR'], Conjuration: ['Calling, binding and banishing spirits. Only for a Conjurer', 'WIL']
};
const MASTERY = {0: ['Forbidden', 'you can’t learn its spells or its skill.'], 1: ['Adept', 'spells up to force 3, skill up to d6.'], 2: ['Practitioner', 'spells up to force 6, skill up to d12, and 2 free points in the skill.'], 4: ['Master', 'spells of any force, and 4 free points in the skill.']};

// How good a die is, in the book's words (p. 49).
const PROFICIENCY = [[0, 'Untrained'], [2, 'Beginner'], [4, 'Novice'], [6, 'Competent'], [8, 'Proficient'], [10, 'Professional'], [12, 'Veteran'], [14, 'Skilled'], [16, 'Expert'], [18, 'Exceptional'], [20, 'Elite'], [22, 'Master'], [24, 'Legendary'], [26, 'Apex']];
const SPEAKS = {2: 'ordering food, asking the way', 4: 'the general idea of a simple talk', 6: 'a conversation, with a small vocabulary', 8: 'fluent', 10: 'eloquent', 12: 'can win over hard hearts'};

// [described as, in play, usual attribute, when another fits, that attribute, page]
const SKILLWORDS = {
  "Deceit": ["Lying, disguises and forged papers","It suits spies, swindlers and anyone living a double life.","CHA","To forge a document","DEX",50],
  "Handle Animal": ["Reading, training and treating animals","It suits grooms, hunters and anyone who keeps beasts. It also covers treating sick animals.","CHA","To read an animal’s mood","AWR",50],
  "Interaction": ["Diplomacy, etiquette, gossip, threats and leadership","Talking someone round, minding your manners at court, hearing rumors, frightening people or leading them.","CHA","To frighten someone by size","STR",50],
  "Market": ["Judging prices, buying and selling","It suits merchants, fences and stewards. It also spots a fake.","CHA","To judge what something is worth","INT",50],
  "Acrobatics": ["Balance, jumping and slipping free","Crossing a rooftop, wriggling out of ropes, or landing where nobody expects.","DEX","To jump far","STR",51],
  "Athletics": ["Climbing, running and swimming. Flying, if you have wings","It suits soldiers, sailors and burglars. With wings, you also fly with it.","STR","To sprint","QUI",51],
  "Perception": ["Spotting, listening and searching. Noticing a lie","Useful for almost everyone. It notices the ambush, the hidden door and the lie.","AWR","To search a room with a method","INT",51],
  "Stealth": ["Hiding, moving quietly and picking pockets","Following someone, hiding a weapon, or lifting a purse.","DEX","To choose the best hiding place","AWR",51],
  "Engineering": ["Designing ships, buildings and big machines","It suits architects, shipwrights and demolition experts. Small devices use Mechanics instead.","INT","To find the weak spot in a wall","AWR",51],
  "Heal": ["Treating wounds, poison and illness without magic","It suits doctors, nurses and field medics. It covers first aid, medicine and surgery.","INT","To operate","DEX",51],
  "Mechanics": ["Building and fixing devices, picking locks, disarming traps","Repairing a gun, picking a lock, disarming a trap, or making do with scrap.","DEX","To work out how something is broken","INT",51],
  "Navigation": ["Finding the way by land, sea or air","It suits captains, pilots and explorers. It also reads and draws maps.","INT","To judge direction without tools","AWR",52],
  "Wilderness": ["Tracking, foraging and living outdoors","It suits hunters, scouts and guides.","AWR","To march through rough country","TOU",52],
  "Ride": ["Riding horses, camels and other animals","It suits cavalry, couriers and country gentry.","DEX","To calm a frightened mount","WIL",52],
  "Drive": ["Driving carts, coaches and steam vehicles","It suits coachmen and getaway drivers.","DEX","To swerve in time","QUI",52],
  "Helm": ["Steering boats and ships","It suits sailors, smugglers and naval officers.","DEX","To read the water ahead","AWR",52],
  "Pilot": ["Flying airships, balloons and brooms","It suits airship crews and anyone who travels by air.","DEX","To dodge in the air","QUI",52],
  "Axes": ["Axes and picks, swung hard","It suits woodcutters, miners and heavy fighters.","STR","To strike before they can","QUI",53],
  "Blades": ["Swords and daggers","It suits duelists, officers and assassins. The most common weapon a gentleman would know.","DEX","To swing a heavy sword","STR",53],
  "Clubs": ["Clubs, maces and hammers","It suits thugs, constables and armored fighters.","STR","To knock someone out quietly","DEX",53],
  "Grappling": ["Wrestling, pinning and throwing","It suits guards and brawlers. It can also take a weapon away.","STR","To trip or disarm","DEX",53],
  "Lashing Weapons": ["Whips, chains and flails","It suits drovers and showmen. A whip can also trip someone or snatch a weapon.","DEX","To swing a flail","STR",54],
  "Polearms": ["Spears, bayonets and other long weapons","It suits soldiers and palace guards. They keep an enemy at a distance.","STR","To set a spear in time","QUI",54],
  "Unarmed": ["Fists, feet, horns and claws","Useful for anyone who may be caught without a weapon.","STR","To place a careful blow","DEX",54],
  "Thrown Weapons": ["Knives, javelins, grenades and rocks","It suits knife throwers and grenadiers.","DEX","To throw a long way","STR",54],
  "Projectile Weapons": ["Bows, crossbows, slings and blowguns","It suits hunters and anyone who needs to shoot without a bang.","DEX","To shoot in the dark","AWR",54],
  "Pistols": ["Shooting any one-handed gun","It suits duelists, guards and highway robbers.","DEX","In a quick draw","QUI",54],
  "Longarms": ["Muskets, rifles and blunderbusses","It suits soldiers, hunters and gamekeepers.","DEX","For a long, careful shot","INT",55],
  "Heavy Weapons": ["Rockets, swivel guns and grenade launchers","It suits trained soldiers and airship gunners.","DEX","To hold a gun steady against its kick","STR",55],
  "Artillery": ["Cannons and mortars, fired by a crew","It suits gunners and officers of artillery.","INT","To see where the last shot fell","AWR",55],
  "Elementism": ["Casting spells of raw energy: fire, ice, lightning","Fire, ice, lightning and raw force.","INT","","",53],
  "Physiomancy": ["Casting spells on the body: healing, augmentations, curses","Healing, strengthening and cursing the body.","WIL","","",53],
  "Sorcery": ["Casting spells on the mind: illusions, charms, compulsions","Illusions, charm and control of the mind.","CHA","For spells that give orders","WIL",53],
  "Spellcraft": ["Casting spells on matter: moving, changing, finding","Moving, changing and finding things.","AWR","","",53],
  "Conjuration": ["Calling, binding and banishing spirits","Calling, binding and banishing spirits.","WIL","","",52]
};
const SKILLGROUP = {Social: 'Social', Physical: 'Physical', Technical: 'Technical', 'Mounted and vehicles': 'Mounted and Vehicles', Combat: 'Combat', Magic: 'Magic'};

const QUALGROUPS = {
  assets: ['Fighting and health', 'People', 'Learning and skill', 'Luck and nerve', 'Magic and spirits'],
  flaws: ['Health and senses', 'Looks', 'People', 'Habits and temper', 'Trouble and luck', 'Learning and skill']
};
// [group, described as, the rule, in play, what each rating means]
const QUALWORDS = {
  "Affinity": [4, "One school of magic comes more easily to you", "A bond with one plane makes its school easier. Shadow helps Sorcery, Light helps Physiomancy, Energy helps Elementism and Spirit helps Spellcraft. Needs a Magic slot of 3 or more.", "Every time you learn or cast a spell from that school.", {"4":"Its spells cost 1 Spell Point less to learn and give 1 less drain. The opposite school costs 1 more.","8":"The same, and the opposite school costs nothing extra."}],
  "Ambidextrous": [0, "Your left and right hand work equally well", "Both hands work equally well.", "Fighting with two weapons, or with the main hand hurt or full."],
  "Aptitude": [2, "You start better than anyone in one skill", "Your one d12 skill can start higher in its branches, such as Rapier under Blades.", "Whenever you do what you are famous for.", {"4":"Branches of that skill can start at d12+d2.","6":"Branches can start at d12+d4, and focus points count double on them."}],
  "Attractive": [1, "Your looks help you get your way", "It helps whenever looks could matter.", "Persuading, negotiating and flirting.", {"2":"+2 steps on those rolls.","4":"+2 steps, and focus points count double on them."}],
  "Attuned to Nature": [4, "Animals and wild places suit you", "+2 steps wherever a feel for nature would help.", "Handling animals and travelling in the wild."],
  "Bland": [1, "People forget your face at once", "Anyone trying to describe you later has to roll Intelligence and Awareness against 20.", "After a crime, or when someone asks who was there. It can’t be taken with the Memorable Flaw."],
  "Contortionist": [2, "You can bend and squeeze where others can’t", "+2 steps whenever being very flexible helps.", "Slipping out of ropes, or hiding in a small space."],
  "Die Hard": [0, "You stay on your feet when you should drop", "At 0 Health you stay awake, acting 1 step worse. If stun alone brings you down, you can roll Toughness and Willpower to stay up.", "The end of a fight that is going badly."],
  "Exceptional Attribute": [2, "One attribute can go past the usual limit", "One attribute can be bought one step higher than normal. You still pay for the step.", "Under 4. Attributes, where that die can reach d14, written d12+d2."],
  "Good First Impression": [1, "People you have just met like you", "+2 steps on social skills with anyone you have never met.", "The first meeting only."],
  "Good Name": [1, "People have heard good things about you", "People have heard good things about you.", "Asking for credit, an invitation or the benefit of the doubt.", {"2":"+2 steps where your name helps.","4":"+2 steps, and focus points count double."}],
  "Grit": [3, "You are hard to frighten", "You keep calm when others would run.", "Threats, monsters and terrible odds.", {"2":"+2 steps to resist fear and threats.","4":"Almost never shaken, except by drugs or magic."}],
  "Gut Instinct": [3, "You can ask your GM yes or no questions and get true answers", "You can ask your GM yes or no questions and get a true answer.", "When the trail goes cold.", {"2":"1 question a session.","4":"2 questions a session.","6":"3 questions a session.","8":"4 questions a session."}],
  "Hard-Hitter": [0, "Your bare fists do real damage", "Your unarmed blows do bludgeoning damage instead of only stun.", "Tavern brawls, or a fight without weapons."],
  "High Pain Tolerance": [0, "Being hurt slows you down less", "You keep acting well while hurt.", "Once you have taken enough damage to suffer penalties.", {"4":"You ignore 1 step of damage penalty.","8":"You ignore 2 steps of damage penalty."}],
  "Highly Educated": [2, "You know about more subjects, and you can read", "Schooling gives more Knowledge Skill Points. Intelligence normally gives 5 for each point of the die.", "Under 6. Skills, and whenever book learning matters.", {"2":"Your Knowledge Skill Points are Intelligence times 7, and literacy in your native language is free.","4":"Your Knowledge Skill Points are Intelligence times 9 and your Language Skill Points times 2. Literacy in every language you speak is free."}],
  "Home Turf": [1, "You know one place inside out", "On home ground, +2 steps on social skills and +4 steps on knowledge.", "Whenever the story goes to your patch of the world.", {"2":"A small place, such as a few streets.","4":"A larger place.","6":"A larger place still.","8":"The largest area that your GM allows."}],
  "Improved Initiative": [0, "You act sooner in a fight", "You roll one more die for Initiative.", "The start of every fight.", {"2":"Adds a d2.","4":"Adds a d4.","6":"Adds a d6.","8":"Adds a d8."}],
  "Linguist": [2, "You pick up languages easily", "Twice as many Language Skill Points. Focus points also count double when speaking.", "Under 6. Skills, and among foreigners."],
  "Lucky": [3, "You can roll some rolls again", "You can roll a skill again and keep the better result.", "Whenever a roll really matters.", {"2":"Once a session.","4":"Twice a session.","6":"3 times a session.","8":"4 times a session."}],
  "Magically Resistant": [4, "Magic may fail on you, helpful spells too", "When a dual or astral spell is cast on you, a d8 decides whether it works. Only for a Magic slot of 1 or 2.", "When a spellcaster targets you, helpful spells included.", {"4":"For a Mundane, the spell fails on an 8.","8":"For a Mundane, the spell fails on a 7 or 8."}],
  "Natural Leader": [1, "People follow you more readily", "+1 step to win people to your plan. Those who follow it get +1 step on Willpower rolls.", "Leading a gang, a crew or a household."],
  "Photographic Memory": [2, "You remember everything", "A check to remember something succeeds, unless it is a botch.", "Recalling a face, a map or a page."],
  "Quick Healer": [0, "You recover in half the time", "You wait half as long between your checks to heal.", "After a fight, when you want to be back on your feet soon."],
  "Sociable": [1, "You start with more people you know", "You begin with 500 sc of contacts for free, on top of the usual 100.", "Under 7. Resources.", {"4":"500 sc of free contacts.","6":"The same, further contacts cost a quarter less, and +1 step when talking to contacts."}],
  "Spirit Affinity": [4, "One kind of spirit likes you", "Spirits of that kind start out friendly. +2 steps when dealing with one.", "Near rivers, forests, or wherever such spirits live."],
  "Tough": [0, "You can take a little more damage", "You can take a little more damage.", "Every time you are hurt.", {"2":"1 more Health.","4":"2 more Health.","6":"3 more Health.","8":"4 more Health."}],
  "Addiction": [3, "You need something, and suffer without it", "You have to buy it every adventure or go without and suffer.", "Whenever money is short or the supply runs out.", {"2":"50 sc an adventure. Without it, −1 step on social skills.","4":"100 sc. Without it, −2 steps on social skills, −1 on Athletics and Perception.","6":"200 sc, and −2 steps on social skills even when paid. Without it, −4 on social skills and −2 on everything else."}],
  "Allergy": [0, "Something ordinary makes you ill", "Name what sets it off.", "Whenever it is nearby, or an enemy finds out.", {"2":"Either common and unpleasant, or rare and deadly.","4":"Both common and deadly."}],
  "Amorous": [3, "You fall for people constantly", "You roll Willpower when someone who attracts you comes by. If it fails, you have to try to charm them.", "Parties, travel, and any attractive enemy."],
  "Amputee": [0, "You have lost a limb", "Anything that needs the missing limb is harder or impossible.", "Fighting, climbing and running.", {"2":"A hand. No two-handed weapons, and −2 steps with work for two hands.","4":"An arm or a leg. Losing a leg also means slow movement and a crutch.","6":"Two limbs."}],
  "Antisocial": [2, "You dislike people, all of them", "−2 steps when dealing with people. Social skills and contacts cost double, and there is no free contact.", "Every conversation."],
  "Bad Name": [2, "People think the worst of you", "Deserved or not, your reputation arrives first.", "Meeting anyone who has heard of you.", {"2":"−2 steps on social skills.","4":"−3 steps, and focus points help half as much."}],
  "Combat Paralysis": [3, "You freeze when a fight begins", "You can only react for up to 5 rounds. A Willpower roll shortens it, but never below 1 round.", "The start of every fight."],
  "Compulsive Liar": [3, "You lie about everything", "You roll Willpower to tell the truth.", "Every honest answer you try to give."],
  "Crude": [2, "You have no manners at all", "−2 steps on social skills in polite company.", "Dinners, courts and drawing rooms."],
  "Dull Sense": [0, "One of your senses works badly", "Choose sight, hearing, smell or touch. Glasses or an ear trumpet can help a little.", "Noticing anything with that sense.", {"2":"−2 steps with it.","4":"−4 steps. Smell stops here, with none left.","6":"−6 steps. Touch stops here.","8":"−8 steps: blind or deaf."}],
  "Easily Angered": [3, "You are quick to start a fight", "You roll Willpower to let an insult pass.", "Insults, shoving, or being hurt.", {"2":"You roll Willpower twice and add the results.","4":"You roll Willpower only once, and focus points help half as much."}],
  "Easily Flustered": [3, "Surprises throw you off", "−2 steps on attributes when startled.", "Ambushes, betrayals and bad news."],
  "Egotistic": [3, "You have to be known for what you did", "You roll Willpower and Charisma not to brag or leave a sign.", "After any success, even a crime."],
  "Fastidious": [3, "You can’t stand being dirty", "Until you clean up, −1 step on Willpower and Awareness.", "After fights, sewers and bad weather."],
  "Gremlins": [4, "Machines break when you touch them", "Clocks, locks and revolvers tend to go wrong in your hands. If you are a Clockgeist, you don’t harm yourself.", "Trains, guns and locked doors."],
  "Gullible": [2, "You believe almost anything", "−3 steps on your attributes when trying to spot a lie.", "Every trick that someone tries on you."],
  "Hemophiliac": [0, "Your wounds keep bleeding", "After a wound, you lose 1 Health every round until someone treats it.", "Every fight that draws blood."],
  "Hero Worship": [2, "One person can do no wrong in your eyes", "You want to impress that person and believe anything they say. There are no dice for this one.", "Whenever that person asks for something."],
  "Hideous": [1, "Your looks put people off", "Your face or body puts people off.", "First meetings, and anywhere looks count.", {"2":"−2 steps on social skills where looks matter.","4":"−4 steps on all social skills, with no focus points."}],
  "Incompetent": [5, "You are hopeless at one skill", "You can’t try that skill untrained, and can’t spend focus points on it.", "Whenever that skill is needed."],
  "Infirm": [0, "One part of your body is very weak", "Strength, Toughness, Dexterity or Quickness is only a d2.", "Under 4. Attributes, and every roll with that die."],
  "Kleptomaniac": [3, "You can’t stop stealing", "You roll Willpower when something is easy to take.", "Shops, parties and other people’s houses."],
  "Lightweight": [0, "Drink, poison and illness hit you hard", "−2 steps on attributes to resist drink, poison and illness.", "Taverns, poisoned cups and epidemics."],
  "Memorable": [1, "People always remember you", "People remember your face, voice or walk. Anyone trying to recognize you later gets +2 steps.", "When you want to go unnoticed, or wear a disguise twice. It can’t be taken with the Bland Asset."],
  "Nemesis": [4, "Someone is out to get you", "An enemy keeps coming back, and killing them doesn’t end it.", "More often as the rating rises.", {"2":"An ordinary enemy, about every fourth adventure.","4":"A real threat, about every third.","6":"An enemy with people to send, about every second.","8":"Powerful, and there nearly every time."}],
  "Not All There": [2, "You see the world differently from everyone else", "You say and do strange things.", "Every conversation.", {"2":"You are odd, but predictable to friends. −2 steps with people.","4":"You are erratic, and speak in riddles. −4 steps with people."}],
  "Overconfident": [3, "You can’t refuse a dangerous challenge", "You roll Willpower and Awareness to say no to an obvious danger.", "Duels, dares and bad odds."],
  "Paranoid": [3, "You see enemies everywhere", "Your GM can make you roll Willpower and Awareness over something harmless. If it fails, you are shaken.", "Several times a session at the higher ratings.", {"2":"Once a session. −1 step on Perception and Interaction when shaken.","4":"Twice a session, −2 steps.","6":"3 times a session, −3 steps.","8":"4 times a session, and those saves fail."}],
  "Personal Code": [3, "There are rules you will never break", "Write the code in a few words.", "Whenever the easy way would break it.", {"2":"It causes some trouble.","4":"It puts you in real danger regularly."}],
  "Phobia": [3, "You are afraid of something mostly harmless", "Near it you roll Willpower, or do everything worse except run.", "Whenever it appears, or an enemy brings it.", {"2":"Roll against 4, or −1 step.","4":"Roll against 8, or −2 steps.","6":"Roll against 12, or −3 steps.","8":"Roll against 16, or −4 steps."}],
  "Portly": [1, "You are slower and less athletic", "−2 steps on Athletics and 1 less Movement Speed. Clothes and armor cost a tenth more.", "Chases, climbing and tailors."],
  "Prejudiced": [2, "You dislike a whole group of people", "−2 steps on social skills with that group. In a fight, you go for them first unless a Willpower roll reaches 8.", "Whenever one of them is in the room."],
  "Radically Honest": [2, "You tell the truth, always", "You only lie in the worst trouble, and then at −2 steps on Deceit.", "Secrets, flattery and awkward questions."],
  "Scrawny": [1, "You are weaker and less imposing", "−1 step on Athletics that needs strength, and on frightening people.", "Climbing, wrestling and making threats."],
  "Small For Your Size": [1, "You are slower and carry less", "1 less Movement Speed, three quarters of the usual load, and −1 step where size helps.", "Marches, crowds and making threats."],
  "Soft": [0, "Any injury slows you down", "Every time you are hurt, everything gets another step worse.", "Every fight."],
  "Spirit Bane": [4, "One kind of spirit hates you", "Spirits of that kind start out hostile. −2 steps when dealing with one.", "Near rivers, forests, or wherever such spirits live."],
  "Stingy": [3, "You hate spending money", "You roll Willpower twice to part with money. It is harder when the price is high.", "Bribes, bills and buying a round."],
  "Uneducated": [5, "You had no schooling, and can’t read", "Your Knowledge Skill Points are Intelligence times 4. You speak only your native language and can’t read or write.", "Under 6. Skills, and with every letter or sign."],
  "Unlucky": [4, "Your GM can make you roll again and keep the worse result", "Your GM can make you roll again and keep the worse result.", "At the worst moment.", {"2":"Once a session.","4":"Twice a session.","6":"3 times a session.","8":"4 times a session."}],
  "Wanted": [4, "The law is looking for you", "Write what you did, or what they think you did.", "Guards, posters and border crossings.", {"2":"A small crime. Guards may not know your face.","4":"Serious. Sheriffs are looking for you.","6":"The law comes after you about every second adventure.","8":"Known in every country, with a huge reward."}],
  "Weak-Minded": [2, "You are easy to persuade or trick", "−2 steps against persuasion, mind magic and lies.", "Every smooth talker you meet."]
};

const LIFEWORDS = {
  Street: 'You sleep outside and live on what you find. −2 steps on social skills, and the constables may move you on.',
  Squatter: 'An empty building you have no right to be in. −1 step on social skills, and you might be jailed.',
  Slumming: 'One rough room and plain food. It neither helps nor hurts.',
  Average: 'A decent cottage or a good room. +1 step on social skills with guests in your home.',
  Classy: 'Good rooms, clothes and food. +1 step on social skills in your home town, and +2 in your home. You have savings to draw on.',
  Luxurious: 'You don’t have to work. +2 steps on social skills in your home town, and +3 in your home. Your savings go much further.'
};
// [described as, what 1 to 4 mean]
const CONTACTWORDS = {
  i: ['Influence', 'How powerful and well-connected they are in their own circle.', ['hardly known', 'knows some people', 'well known where they live', 'knows everyone who matters there']],
  l: ['Loyalty', 'How far they will go for you.', ['a business associate', 'a buddy', 'a friend', 'a bosom companion']],
  a: ['Ability', 'How good they are at their trade.', ['competent', 'good', 'very good', 'among the best']]
};

// What to write about, from the character's own choices.
const ASKS = {
  looks: q => q.length ? `You took ${q.join(' and ')}. What do people see or remember?` : 'What do people notice first?',
  person: q => q.length ? `You took ${q.join(' and ')}. How does your character feel about that?` : 'How do they treat strangers, and friends?',
  story: m => 'The premise is one press away, under Premise at the top.' + (m > 2 ? ` You are a ${['', '', '', 'Caster', 'Mage', 'Conjurer'][m]}: who taught you, or did you teach yourself?` : ''),
  family: () => 'Write what you know. Your GM decides how it fits the world.',
  secret: () => 'For example, something you don’t want in the story. No other player sees it.'
};
const STATES = {progress: ['In progress', 'You are making it. Your GM can see it.'], waiting: ['Waiting for GM Approval', 'You sent it. Take it back if you want to change something.'], changes: ['Changes requested', 'It is yours to change again.'], approved: ['Approved', 'Ready for the game. Print it, or keep it open while you play.']};

// What rules.js says about a broken rule, said to the player. [what it matches, how to say it, how to fix it]
const POINTS = [[/build point/g, 'Build Point'], [/attribute point/g, 'Attribute Point'], [/knowledge point/g, 'Knowledge Skill Point'], [/language point/g, 'Language Skill Point'], [/(?<!Knowledge |Language |Active )\bskill point/g, 'Active Skill Point'], [/school point/g, 'School Mastery Point'], [/spell point/g, 'Spell Point'], [/spare flaw/g, 'extra Flaw'], [/\basset/g, 'Asset'], [/\bflaw/g, 'Flaw'], [/\bAssets and flaws\b/g, 'Assets and Flaws'], [/magic slot/g, 'Magic slot'], [/slot at/g, 'slot at'], [/a lifestyle/g, 'a Lifestyle'], [/human bonus/g, 'Human bonus'], [/^More than 5 a/, 'More than 5 A'], [/rating 2 Asset/, 'Asset with a rating of 2'], [/ is rating /, ' has a rating of '], [/The book asks GMs to forbid this\./, 'Only one slot can be that number.'], [/Spell Points need/, 'Extra Spell Points need']];
const SAY = t => POINTS.reduce((s, [r, x]) => s.replace(r, x), t);
if (typeof module !== 'undefined') module.exports = {SHEET, PARTS, ROLES, SLOTWORDS, MAGICSLOT, SLOTEG, RACEWORDS, ATTRWORDS, SCHOOLWORDS, MASTERY, PROFICIENCY, SKILLWORDS, QUALGROUPS, QUALWORDS, LIFEWORDS, CONTACTWORDS, ASKS, STATES, SAY};
