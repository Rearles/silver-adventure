// Weapons, armor and goods of chapters 8 and 9. Wording is our own; the rules are on the page given.
// The numbers for weapons and armor are in rules.js, because the sheet and the checks use them.

// How people react to seeing a weapon carried in the open (p. 157).
const REACT = {
  b: ['Nobody minds', 'People won’t think twice about it.'],
  w: ['Watched', 'People keep an eye on whoever carries it.'],
  c: ['Uneasy', 'People grow wary.'],
  h: ['Hostile', 'People expect trouble, and guards step in.'],
  g: ['Hunting', 'Fine for a hunter, strange at a party.']
};
/* In every text below, @ is the NPC, [Ride] is a link to that skill, {+1 Stealth} says what the
   step does to that skill's die, and {87} is a page of the rulebook. creator.js fills them in. */
// [skill, page, what the group is, {weapon: [reaction, where it is accepted, what it is, Conceal, why, more]}, what holds for the whole group]
// Conceal is a number of steps, x when it can't be hidden, or empty when the book gives none.
const ARMS = [
  ['Blades', 158, 'Swords and knives. One-handed.', {
    Broadsword: ['h', 'an army', 'A big, straight, heavy sword for slashing. Its weight is what makes it hit as hard as a two-handed axe.', -3, 'the blade is long, wide and stiff', ''],
    Cutlass: ['w', 'an army', 'A short, sturdy sword that both cuts and stabs. Soldiers and sailors carry it as a second weapon, because it still swings in a crowd or below deck.', -1, 'it is short for a sword, but still a sword', ''],
    Dagger: ['b', '', 'A small knife made for stabbing. It does little damage, and makes up for it by being light, cheap and easy to hide.', 2, 'it is small and thin enough for a boot or a sleeve', ''],
    Rapier: ['w', 'an army', 'Long, narrow and quick, made to stab rather than slash. It has gone out of fashion, and these days mostly duelists wear one, so the authorities watch whoever does.', -3, 'the blade is very long', ''],
    Saber: ['w', 'an army', 'A curved sword for slashing, loved by cavalry because the curve lets it cut and pull free at a gallop. People see a soldier’s weapon and keep their distance.', -2, 'the curve shows under a coat', ''],
    Smallsword: ['b', '', 'The light, thin sword a gentleman wears. It came from the rapier, but it is seen as a sign of rank instead of a threat.', -1, 'it is thin and light, but as long as a leg', '']},
    'A blade has a grip for one hand only, so holding it with two adds nothing. {94}'],
  ['Pistols', 163, 'One-handed guns for close range.', {
    'Belt Pistol': ['h', 'an army', 'The middle size, worn on the belt or in a holster. Officers and mercenaries like it because it hits well and is still handy.', 2, 'it lies flat against the body', ''],
    'Horse Pistol': ['h', 'an army', 'Long and heavy, and usually carried on a saddle. Its large ball makes it the hardest hitter of the pistols, which suits cavalry, coach guards, pirates and highwaymen.', 1, 'it has no stock, though the barrel is long', ''],
    'Pocket Pistol': ['w', '', 'Tiny and light, for people who want protection without the look of a weapon. The small ball does less harm and doesn’t carry far.', 4, 'it was designed to vanish into a purse, a muff or a pocket', '']},
    'A pistol fires once and then takes about 20 seconds to load, so many people carry two. {88} Rain, mud or a dirty barrel can stop it from firing at all. {91, 92} Once it is empty it still works as a club, using Pistols at 2 steps harder. {89}'],
  ['Longarms', 163, 'Two-handed guns with a stock.', {
    Blunderbuss: ['h', 'an army', 'A short gun with a wide mouth that sprays several balls at once.', -2, 'it is short for a longarm, but thick', 'The spray. Close up, all the shot lands in one target for 2d8. Farther out it spreads: d8 to each of three people, then d4 to each of five. Beyond the first range it can’t be aimed at one part of the body.\nAt arm’s length. The barrel gets in the way, so shooting someone right beside them is 1 step harder. {89}'],
    Carbine: ['g', '', 'A short, light gun made for riders. It fires a heavy pistol ball, so it hits harder than a Fusil but doesn’t reach as far.', -2, 'it is the shortest of the ordinary longarms', 'At arm’s length. The barrel gets in the way, so shooting someone right beside them is 1 step harder. {89}'],
    Fusil: ['g', '', 'A light and accurate hunting gun, also called a fowler. The smaller shot does less harm, but no other longarm here shoots as far.', -4, 'the barrel is long', 'At arm’s length. The long barrel gets in the way, so shooting someone right beside them is 2 steps harder. {89}\nWith a Bayonet. It turns into a spear that reaches 1 m. {160}'],
    Musket: ['h', 'an army', 'The ordinary soldier’s gun: large, powerful and too big to fire from a horse. Anyone who carries one out of uniform will be questioned.', -4, 'it is almost as tall as the person who carries it', 'At arm’s length. The long barrel gets in the way, so shooting someone right beside them is 2 steps harder. {89}\nWith a Bayonet. It turns into a spear that reaches 1 m. {160}\nAs a club. Turned around, the heavy stock does d6 damage.']},
    'A longarm fires once and then takes about 20 seconds to load. {88} Rain, mud or a dirty barrel can stop it from firing at all. {91, 92} In a fight up close it can be swung using Longarms at 2 steps harder. {89}'],
  ['Clubs', 159, 'Blunt weapons that break bones.', {
    Club: ['c', '', 'A stout piece of wood, metal or stone. Some are carved to show rank.', 0, 'it is as long as an arm, but simple in shape', ''],
    Hammer: ['b', '', 'Close to a carpenter’s tool, which is why nobody looks twice at it.', 0, 'it is small, but the head is an awkward shape', ''],
    Mace: ['h', '', 'A massive metal club with ridges on its head. The ridges put all the force on a small spot, and that is what breaks through armor.', -3, 'the head is large and heavy', ''],
    Maul: ['c', '', 'A two-handed sledgehammer built to survive a battle. It hits as hard as a greataxe and crushes armor as well.', '', '', ''],
    Sap: ['c', '', 'A small bag of sand or dirt. It gives way when it hits, so it knocks people out instead of breaking bones. Good for taking someone alive.', 1, 'it is only a small, soft bag', ''],
    Warhammer: ['h', '', 'Between a carpenter’s hammer and a sledge. It was made to dent armor and crack skulls.', -3, 'it is long and heavy at one end', '']},
    'Blunt weapons do bludgeoning damage: half of it is a real wound, and the other half only stuns and heals quickly. {94}'],
  ['Axes', 158, 'Chopping weapons, and good tools too.', {
    'Battle Axe': ['h', 'an army', 'A one-handed axe with a large blade. Nobody would mistake it for a tool.', '', '', ''],
    Greataxe: ['h', 'an army', 'A huge axe with two blades, swung with both hands. All that weight gives it its damage, and people are afraid of whoever carries it.', 'x', '', ''],
    Hatchet: ['c', 'the frontier or a woodshop', 'A small axe for clearing brush. It is a tool first, so it does little damage.', -1, 'it is short, but the head sticks out', ''],
    Pickaxe: ['c', 'a mine', 'Much like a miner’s pick. The point that breaks rock also goes through armor.', -3, 'it is long, and the head is as wide as a chest', ''],
    "Pioneer's Axe": ['c', 'a forest', 'A plain woodcutter’s axe. It fells trees and opens doors, and it hits just as hard in a fight.', -4, 'the handle is long', ''],
    Tomahawk: ['c', 'the frontier', 'A small, light axe balanced for throwing.', '', '', 'Thrown. This is what it is made for: d6 damage, using the skill [Thrown Weapons]. {161}\nIn the hand. The balance is wrong for chopping, so with the skill [Axes] it does only d4 and is 1 step harder to use.'],
    'War Pick': ['h', 'an army', 'A pick made for war, all metal and small enough for one hand. It does little damage, but nothing else in the hand goes through armor so well.', '', '', '']},
    'An axe has to be swung, so it works best with Strength. {156}'],
  ['Polearms', 160, 'Long two-handed weapons that keep others at a distance.', {
    Bayonet: ['h', 'an army', 'A spike that fits over the muzzle of a gun and turns it into a spear, for when there is no time to load.', '', '', 'On a gun. On a Musket or a Fusil it reaches 1 m. On a shorter gun it has no reach. Fixing it takes 2 actions, and shooting is 1 step harder while it is on, because the gun is no longer balanced. {89, 160}\nBleeding. The wound keeps bleeding: 1 damage each round until someone treats it. {94}\nWithout the skill. Someone who has [Longarms] but not Polearms can use that at 2 steps harder. Held in the hand like a dagger, it uses [Blades] at 2 steps harder.'],
    Glaive: ['h', 'an army', 'A blade on a long pole. The length gives a strong arm more swing, and that is where the damage comes from.', 'x', '', ''],
    Halberd: ['h', 'an army', 'An axe head, a spear point and a hook on one pole. For guards it is also a badge of office.', 'x', '', 'Three tools in one. The axe side does d10 and the spear point d8. The hook trips people and pulls riders off their horses.'],
    Lance: ['h', 'an army or a hunt', 'A long spear for riders, who put the weight of the horse behind it.', 'x', '', ''],
    Spear: ['h', 'an army or a hunt', 'A blade on a long pole. Armies find it old-fashioned, but hunters still trust it to keep a boar at a distance.', 'x', '', ''],
    Spontoon: ['h', 'an army', 'A short, often richly decorated spear that shows who the officer is.', 'x', '', 'Both ends. It can also be used as two quick weapons, with no reach. The first attack is then 4 steps harder and the second 6 steps harder. The blunt end bruises. {94, 160}'],
    Quarterstaff: ['b', '', 'A stout stick about 2 m long. To most people it is a walking stick, so it goes almost anywhere.', 'x', '', 'Two ways to hold it. As one long weapon it reaches 1 m. With both ends it makes two quick attacks, the first 4 steps harder and the second 6 steps harder, and has no reach. Changing between them is free. {94, 160}']},
    'A polearm hits people before they can come close. That length is also why it is hard to carry around town and useless in a wrestling match. {94, 160}'],
  ['Lashing Weapons', 159, 'Whips and chains, which can also trip people.', {
    Bullwhip: ['b', '', 'A long leather whip. It hardly wounds anyone, but it controls a fight from a distance.', 3, 'it coils up under a coat or in a bag', 'Anywhere in reach. It hits people right beside them and up to 3 m away, with no penalty.\nTrip, pull or disarm. They aim for a foot, a neck or a weapon hand. If that hits, they wrestle with the skill Lashing Weapons instead of Grappling, from a safe distance.'],
    'Weapon Chain': ['b', '', 'A chain with a weight on one end.', 1, 'it folds up under a coat or in a bag, though it is heavy and clinks', 'Trip. They aim for a foot. If that hits, they wrestle with the skill Lashing Weapons instead of Grappling to bring the other person down.'],
    Flail: ['c', '', 'A spiked ball on a chain, fixed to a handle. The ball picks up speed as it swings, so it does much more damage than the other two.', '', '', '']},
    'The loose part whips around and builds up speed, so practice counts for more here than strength.'],
  ['Thrown Weapons', 161, 'How far they fly depends on Strength.', {
    Bolo: ['b', '', 'Weights on a cord, thrown to wrap around someone’s legs. It does no damage. It stops a runaway.', '', '', 'Tripping. If it hits, they make a free wrestling roll with the skill Thrown Weapons instead of Grappling. If they win, the other person falls down.'],
    Javelin: ['c', 'a hunt', 'A short spear made for throwing. It is heavier than a knife, so it does the most damage of the thrown weapons, and it is balanced to fly twice as far.', -2, 'it is as long as a short spear', ''],
    Shuriken: ['c', '', 'A small, flat metal star with many points.', 4, 'it is flat and hardly bigger than a coin', ''],
    'Throwing Knife': ['c', '', 'A dagger with its weight moved so that it flies straight.', 3, 'it is small, flat and light', 'In the hand. The balance that makes it fly well makes it a poor dagger: it uses the skill [Blades] at 2 steps harder.']},
    'Throwing takes 2 actions: one to draw and one to throw. {93}'],
  ['Projectile Weapons', 162, 'Bows, crossbows and slings.', {
    'Hand Crossbow': ['g', '', 'A tiny crossbow on a pistol grip. It does little damage by itself and is mostly used for poisoned darts.', '', '', ''],
    'Heavy Crossbow': ['h', 'an army', 'A massive crossbow with a steel bow and a winch.', -4, 'it is wide, heavy and all corners', 'Slow to load. The string is too strong to pull by hand, so winding it takes 5 actions. That same strength is why it hits so hard and goes through armor.\nAt arm’s length. It is long, so shooting someone right beside them is 2 steps harder. {89}'],
    'Light Crossbow': ['g', '', 'A crossbow that can be drawn by hand.', -4, 'the bow across the front is wide', 'Quick to load. It takes a single action, but the weaker string also means less damage.\nAt arm’s length. Shooting someone right beside them is 1 step harder. {89}'],
    'Medium Crossbow': ['g', '', 'An old-fashioned crossbow with an iron lever to pull the string back.', -4, 'the bow across the front is wide', 'Loading. The lever takes 3 actions. The stronger string is what lets it go through some armor.\nAt arm’s length. Shooting someone right beside them is 1 step harder. {89}'],
    Longbow: ['g', '', 'A very large bow. All its force comes from the arms that draw it.', -4, 'it is as tall as a person', 'On foot only. It is too long to use on a horse.\nAt arm’s length. Shooting someone right beside them is 1 step harder. {89}'],
    Shortbow: ['g', '', 'A smaller bow that can also be used from the saddle.', -3, 'it is long and can’t be folded', 'At arm’s length. Shooting someone right beside them is 1 step harder. {89}'],
    Sling: ['b', '', 'A pouch on two cords. Whirling it around gives a plain stone enough speed to hurt.', '', '', '']},
    'These make no bang and no smoke, but wind and distance bother them twice as much as they bother a gun. Unless loading takes longer, each shot takes 2 actions: one to get ready and one to shoot. {92}'],
  ['Heavy Weapons', 164, 'Guns too large for one person to carry about. Found on ships, walls and wagons.', {
    'Defense Repeater': ['h', 'an army', 'A large musket with a crank that keeps firing as long as someone turns it. It is meant to hold a wall or a ship against many people.', 'x', '', 'Up to 4 shots in one action. Aimed at one spot, each shot after the first makes the attack 1 step harder, but a hit rolls d10 for every shot fired. Sprayed wide, they roll once for each shot and keep the best, and a hit does d10.\nReloading. Changing the cylinder takes 6 actions, so many crews keep spare ones loaded.'],
    'Shoulder Mortar': ['h', 'an army', 'A short, fat barrel on a musket stock. It throws a grenade much farther than an arm can.', -4, 'the barrel is short, but very thick', 'Needs a support. It kicks hard. Unless its hook rests on a wall or something as firm, it is 2 steps harder to use.\nWhat it does. The damage is that of the grenade, which is bought separately. Fired straight at one person, the grenade also hits for d12 before it explodes.'],
    'Swivel Gun': ['h', 'an army', 'A small cannon on a pivot, like a giant blunderbuss.', 'x', '', 'Grapeshot. Many small balls spread as they fly: 2d12 to one target up close, d12 to each of three farther out, and d6 to each of five at long range.\nSolid shot. A single ball does 2d8 and is accurate up to 40 m.'],
    'Wall Gun': ['h', 'an army', 'A musket made too big for a person. It is used from fortress walls, and sometimes for hunting elephants.', 'x', '', 'Needs a support. It is so heavy that a human-sized person who fires it without one is 4 steps worse. Someone much larger, with Strength of at least d12+d6, can use it like a musket.\nAt arm’s length. Shooting someone right beside them is 3 steps harder. {89}']},
    'These are meant for a crew and a fixed place, so they suit a guard post, a ship or a war wagon better than a single NPC.'],
  ['Grenades', 161, 'Thrown with the skill Thrown Weapons. Highly illegal: showing one can mean jail.', {
    'Grenade, Acid': ['h', '', 'A glass or clay jar of acid with a small charge that bursts it.', 0, 'it is a fist-sized ball', 'What it does. Everyone within 2 m takes d2 damage a round for 8 rounds, unless they wash it off. It is weak at first and adds up.'],
    'Grenade, Explosive': ['h', '', 'An iron ball packed with gunpowder. The blast itself does the harm.', 0, 'it is a fist-sized ball', 'What it does. 2d12 to anyone in the same spot or right beside it. A blast fades fast, so every meter farther away is 4 steps less damage.\nArmor. It protects only half as well, because a blast comes from all sides.'],
    'Grenade, Flash': ['h', '', 'Packed with magnesium, which burns with a blinding white light.', 0, 'it is a fist-sized ball', 'What it does. Everyone within 6 m must save with Quickness or be blind for 1 round. Within 2 m it also stuns for d6, and anyone in the same spot is burned for d6 more.'],
    'Grenade, Incendiary': ['h', '', 'Bursts into liquid fire, to drive people out of a place.', 0, 'it is a fist-sized ball', 'What it does. Everything within 2 m burns for d4 damage a round for 5 rounds, or until someone puts it out.'],
    'Grenade, Smoke': ['h', '', 'Makes a cloud to escape through or attack from. It harms nobody.', 0, 'it is a fist-sized ball', 'What it does. The cloud grows 3 m a round for 10 rounds and drifts with the wind. Nobody can see through it. Inside, someone 1 m away is 4 steps harder to hit or notice, at 2 m it is 6 steps, and beyond that 8. {88, 162}'],
    'Grenade, Spherical Case': ['h', '', 'An iron shell packed with lead shot, so that it harms people farther away.', 0, 'it is a fist-sized ball', 'What it does. 2d12 to anyone in the same spot or right beside it. The shot keeps its force better than a blast, so every meter farther away is only 2 steps less damage. {162}'],
    'Grenade, Thunder Bomb': ['h', '', 'All noise. It is made to stun a room, not to kill.', 0, 'it is a fist-sized ball', 'What it does. Everyone within 4 m must save with Toughness and Quickness or be deaf for d4 rounds. Within 2 m it also stuns for d6, and anyone in the same spot loses an action. {162}']},
    'Using a grenade takes 3 actions: get it ready, light it, throw it. It has to be thrown in the turn it is lit. They roll against the distance in meters, and a miss lands somewhere nearby. {91}']
];
// Which weapons are small, and which need both hands (p. 158 to 164).
const SMALL = ['Dagger', 'Hammer', 'Tomahawk', 'Belt Pistol', 'Pocket Pistol'], BOTH = ['Greataxe', 'Pickaxe', "Pioneer's Axe", 'Maul'];
// {piece: [kind, what it is, how it passes for ordinary clothes, why it slows people down, more]}
const ARMORWORDS = {
  'Armored Coat': ['Body', 'It looks like a greatcoat, with metal plates and rings sewn inside. It covers the arms and thighs as well as the body.', 'It passes for an ordinary greatcoat', 'all that metal hangs from the shoulders', ''],
  'Buff Coat': ['Body', 'A long coat of thick, rough leather. It turns aside small cuts and glancing shots, and no more than that. It covers the arms, body and thighs.', '', 'thick leather is a little stiff', ''],
  'Brigandine Waistcoat': ['Body', 'A leather waistcoat with small steel plates riveted inside. Gentlemen like it, because it protects well and still looks smart.', 'The plates are on the inside', 'even small plates are stiffer than cloth', ''],
  'Plate Vest': ['Body', 'Solid metal plates, worn like a waistcoat. It is cheap for what it stops, because it is heavy and clumsy.', 'It is cut to look like an ordinary waistcoat', 'solid plates don’t bend', ''],
  Cuirass: ['Body', 'A breastplate shaped from one solid piece of steel. It covers the chest and back.', 'Everybody knows a breastplate when they see one, so it takes a lot of covering up', 'a solid shell doesn’t bend at all', 'Against AP. There are no gaps between plates, so a weapon’s AP counts only half. The AP of spells still counts in full.'],
  Buckler: ['Shield', 'A small plate held in the hand. It knocks blows aside, and teeth out.', '', '', 'Too small to hide behind. Unlike the larger shields, it can’t be set against one side of the fight.'],
  Targe: ['Shield', 'A shield of medium size, strapped to the arm. It protects the body and that arm.', '', 'it is an arm’s weight to carry around', ''],
  Scutum: ['Shield', 'A very large shield. Set in front of them, it covers everything from just below the eyes to the ankles.', '', 'it is as heavy as a child and bumps into everything', ''],
  'Leather Cap': ['Head', 'A plain cap of hard leather. Better than nothing.', '', '', ''],
  'Iron Hat': ['Head', 'An iron helmet in the shape of a hat, covered with cloth.', 'It passes for an ordinary hat', '', ''],
  Coif: ['Head', 'A hood of metal rings. It clinks, and blocks the view to the sides.', '', 'it clinks and blocks part of their view', ''],
  'Steel Helmet': ['Head', 'A full metal helmet, often with a crest over the top.', '', 'it covers the ears and most of the view', ''],
  'Armored Goggles': ['Head', 'Heavy goggles with round, bulletproof lenses. Hardened glass is hard to make, so they cost a lot.', '', 'they are heavy and narrow the view', 'With other headgear. They fit under any hat or helmet, and the penalties add up.']
};
const ARMORALL = 'Several pieces can be worn together to protect more of the body, but not two on the same place. They then take the worst penalty of each, Dexterity is held back 1 step more, and all the extra drain adds up. {172}';
// Everything else: category, then group, then name|price|page|what it is.
const GOODS = Object.entries({
  'Everyday Gear': {
    'Kits and tools': `Adventurer's Kit|500|142|A pack of basics: blanket, rope, torches, food and so on. When they need something simple, ask the GM if it is in there. Saves a lot of bookkeeping.
Lockpick|20|146|Needed to pick locks properly. A hairpin is 2 steps worse.
Crowbar|2|145|+1 step to pry things open.
Drill|5|145|Makes holes in wood, stone or metal.
Saw|1|149|Cuts wood, and bars in time.
Glass Cutter|50|146|Gets through a window quietly.
Smithing Hammer|12|150|Needed for smithing. Also a d4 club.
Sledge Hammer|24|149|+1 step to smash doors and chests. Also a d8 club.
Shovel, Entrenching|18|149|A small digging shovel.
Mining Pickaxe|20|147|Needed for mining. Also a d6 weapon.
Block and Tackle|50|143|+2 steps of Strength to lift or pull. The rope is extra.
Wire Cutters|280|151|Cuts wire without a sound.
Wire|140|150|Thin copper. Strong, and it carries heat and electricity.
Glue|5|145|Holds when it dries, and gives way to steam.
Sewing Needle|5|149|For mending clothes.`,
    'Camp and travel': `Bedroll|5|143|+1 step against the weather while asleep.
Blanket|2|143|+1 step against cold.
Tent|10|150|Shelter for two people.
Cot|20|145|A folding bed that keeps them off the ground.
Hammock|2|146|Sleep between two trees or posts.
Canvas Tarp|5|144|A sail, a ground cover or a simple tent.
Canteen|2|144|Holds 1 liter.
Pot|8|148|Cooks for one or two people.
Cauldron|12|144|A large iron pot, for soup or potions.
Rope, hemp, 10m|5|149|Ordinary rope. Heavy.
Rope, silk, 10m|25|149|Stronger, and a fifth of the weight.
Rope, aetherite, 10m|250|149|The strongest, and it carries magic along its length.
Grappling Hook|10|146|Thrown with Thrown Weapons.
Piton|0.6|148|A spike to hold a climbing rope.
3m Ladder, wood|4|151|Simple, bulky and heavy.
5m Ladder, rope|2|151|Rolls up small. +4 steps to climb.
Pole|1|148|A long stick for poking at things from a distance.
Twine|0.1|150|A 10 m ball of string.
Wooden Stake|0.5|151|For tents, doors and vampires.
Parachute|700|147|Slows a fall to a safe speed.
Air Bladder|1|142|One more breath under water or in bad air.
Barometer|330|143|+1 step to judge weather or height.
Compass|100|144|+1 step to find the way.
Sextant|2000|149|+2 steps to find the way, for those with Navigation.`,
    'Bags and holders': `Knapsack|4|146|A backpack for up to 20 kg.
Haversack|4|146|A shoulder bag for up to 10 kg.
Bag (Large)|0.5|143|Leather, for up to 10 kg.
Bag (Small)|0.2|143|Leather, for up to 5 kg.
Waterproof Bag|7|150|Keeps up to 5 kg dry.
Belt Pouch|1|143|Small things within quick reach.
Map Case|30|147|A waterproof tube for maps and scrolls.
Bottle|3|143|Glass with a cork, 750 ml.
Flask|2|145|Holds half a liter.
Hip Flask|9|146|Flat and curved, so it is easy to hide.
Jug|1|146|Holds 4 liters.
Vial|10|150|Holds 100 ml, and most liquids don’t harm it.
Chain|200|144|3 m of iron links.
Padlock|20|147|A simple lock with a key. Threshold 10 to pick.`,
    'Light and fire': `Lantern|10|146|Steady light, with a shutter to hide it. Burns oil.
Torch|0.5|150|Bright light for an hour.
Candle|0.1|144|A dim light that wind and rain put out.
Candle Lantern|20|144|Keeps a candle safe from wind and rain.
Oil Lamp|50|147|Good light for a room.
Oil, 1 hour|10|147|Fuel for a lantern. Spilled, it is slippery, and it burns.
Flint and Steel|0.3|145|Lights a torch in 1 action, a lantern in 3.
Matches|3|152|A box of 10. +1 step to light a fire.`,
    'Writing and seals': `Journal|50|146|A blank leather book of 100 pages.
Paper|1|147|One sheet.
Ink|20|146|A vial of black ink.
Inkpen|4|146|A metal nib that lasts.
Quill|0.3|148|A feather pen. Cheap, but it wears out.
Chalk|0.5|144|Marks almost anything. +1 step to keep a grip.
Sealing Wax|8|149|Closes a letter.
Seal, Official|46|149|Marks a document as approved by its owner.
Signet Ring|56|149|A seal worn as a ring. A letter from a house carries its mark.
Wax Blank|130|150|Takes a copy of a key or a seal, to forge later.`,
    'Seeing and measuring': `Spyglass|2000|150|+2 steps to see things far away.
Magnifying Glass|500|147|+2 steps to notice something very small.
Mirror|35|147|Check your looks, or look around a corner.
Ear Trumpet|20|145|+1 step to hear, even through a door.
Pocket Watch|600|148|Keeps good time, and shows that they can afford one.
Hourglass|100|146|Measures a fixed time.
Merchant's Scale|50|147|+1 step to judge value and spot false coins.
Thermometer|15|150|Shows the temperature.
Magnet|5|146|Holds up to 1 kg, and finds iron.
Whistle|6|150|One loud note, good for simple signals.
Signal Horn|15|149|Can be heard 2 km away over a battle.`,
    'Tricks and trouble': `Disguise Kit|5|145|+1 step to disguise, after 15 minutes of work.
Skeleton Key|20|149|Opens simple locks with a d2 and Intelligence.
Caltrops|50|143|Spikes for 4 square meters. d4 to the foot of anyone who steps on them.
Marbles|1|147|Trip people over 5 square meters, or make a noise around a corner.
Flypaper|1|145|Catches flies, and holds broken glass quietly in place.
Powder Dust|0.2|148|Shows footprints, drafts and invisible people.
Manacles|150|147|−2 steps to anything that needs free hands, or free feet.
Earplugs|0.5|145|+1 step against noise, −1 step to hear.
Perfume|24|148|+1 step to make an impression. The wrong one does the opposite.
Brass Knuckles|15|143|Punches do real harm instead of stun.
Folding Knife|5|145|A small dagger that folds. +2 steps to hide.`,
    'For weapons': `Concealed Sheath|200|145|+1 step to hide one dagger or pocket pistol.
Quick Draw Holster|500|148|Draw and attack in one action, with Quickness d8 or d10.
Weapon Cord|5|150|A dropped weapon is back in hand with 1 action.
Bandolier|10|143|Holds 8 small weapons or 60 cartridges.
Cartridge Box, Waist, 18|18|144|Holds 18 paper cartridges.
Cartridge Box, Shoulder, 26|26|144|Holds 26 paper cartridges.
Cartridge Box, Shoulder, 36|36|144|Holds 36 paper cartridges.
Cartridge Wallet|20|167|Holds breech cartridges.
Breech cartridge|50|167|A spare cartridge for a modern breech-loader. It can be refilled.
Powder Horn|13|148|20 measures of black powder. Lit and thrown, it does d8.
Quiver|10|149|Holds 24 arrows.
Telescopic Scope, per rating|1150|167|Each rating removes 1 step of range penalty.`},
  Clothing: {
    Everyday: `Worker's Outfit|10|178|Plain and practical. What the working class wears.
Common Attire|30|178|A coat and waistcoat, or a jacket and petticoats. What most people wear.
Fancy Suit|100|178|Good cloth in the latest cut. Expected of people with money.
Opulent Threads|1000|178|Silk, lace and gold thread. Expected at court.`,
    'Weather and hiding': `Greatcoat or cloak|100|178|+1 step against cold and rain, and it hides what is under it.
Longcoat|50|178|Things under it are half again as easy to hide.
Oilskins|200|178|+2 steps against rain and spray.
Arctic Outfit|500|178|+2 steps against great cold.
Desert Outfit|100|178|+1 step against great heat.`},
  'Animals and Vehicles': {
    'Riding animals': `Racing Horse|1000|185|Sleek and fast: +1 step to Quickness and Dexterity.
War Horse|1100|185|Large, tough and not afraid of battle.
Pony|400|185|For gnomes, goblins, sprites and dwarves. A little weaker than a horse.
Dromedary Camel|700|186|One hump. Weeks without water, and good in great heat.
Bactrian Camel|800|186|Two humps. Weeks without water, and good in great cold.
Forest Elephant|3000|186|Smaller, quicker and angrier. Room for a driver and one rider.
Bush Elephant|6000|186|Carries a driver and a howdah for four.
Mammoth|10000|186|Stronger still, and at home in the snow.`,
    'Working animals': `Work Horse|600|185|The ordinary horse.
Draft Horse|700|185|Heavy and strong, but slower. Pulls coaches and wagons.
Mule|350|185|Small, slower and very stubborn.
Oxen|500|186|Slow and strong. Lives on grass.
Yak|700|186|An ox for high, cold places. It can be ridden.`,
    'Riding gear': `Saddle|100|187|Without one, riding is 3 steps harder.
Bit and Bridle|10|186|+1 step to steer an animal.
Riding Crop|10|187|+1 step to control speed. Doesn’t add to the bridle.
Harness|90|186|Lets an animal pull a load or a vehicle.
Pack Saddle|100|187|For loads instead of a rider. A horse carries 100 kg.
Saddlebags|10|187|Room for 20 kg behind the saddle.
Saddle Holsters|10|187|For pistols or a carbine. Up to four on one saddle.
Howdah, 1 person|200|186|A covered seat for a camel or an elephant.
Howdah, 4 person|2000|186|A covered cabin for four on a large elephant.`,
    Vehicles: `Cab|1000|187|A light two-wheeled carriage. A driver and three passengers.
Carriage|3200|187|Four sit inside in comfort. Needs 2 or 4 horses, bought separately.
Stagecoach|5000|188|Nine to twelve people inside. Needs 4 to 8 horses.
Cart|400|187|Two wheels, for small loads. One or two horses.
Wagon|600|188|Four wheels, for heavy loads. Two or more animals.
Tachanka|3000|188|A war wagon with room for one heavy weapon and a crew of three.
Clockwork Curricle|15000|187|A sporting carriage for two, driven by clockwork and steam. Very fast.
Iron Horse|12000|188|A steam engine that pulls like four horses.
Steam Carriage|20000|188|Ten passengers, no horses. Needs a driver, a stoker, coal and water.`},
  'Magic and Inventions': {
    Alchemy: `Acid Flask|35|151|Thrown, d2 a round for 4 rounds. It also eats through small things.
Liquid Fire|150|152|Thrown, d6 a round for 6 rounds. Water doesn’t put it out.
Liquid Nitrogen|100|152|Thrown, d6 a round for 4 rounds. Poured on a lock, it makes it brittle.
Bottled Lightning|300|151|One bolt: d12, and the target loses an action.
Smoke Pellet|35|152|Fills 3 m with smoke for one round.
Thermite|100|153|Burns through almost any object: 30 damage. Not for throwing.
Alchemical Glue|40|151|Sets in 18 seconds, and holds for good.
Universal Solvent|30|153|Dissolves glue, even the alchemical kind.
Balloon|700|151|Carries a note or a candle into the air.
Dragon Fountain Firework|100|152|A stream of sparks for a minute, used like a club: d6 fire.
Screaming Pinwheel Firework|75|152|Spins, sparks and shrieks for 4 rounds. A good distraction.
Star Candle Firework|60|153|Fires 6 bright stars that light up the dark and blind people.`,
    Machines: `Automated Lockpick, per rating|600|151|Picks locks for someone who can’t. 1 step of skill for each rating, up to 5.
Gas Mask|2000|152|Protects from poison in the air. The filter lasts a day.
Atmospheric Apparatus|8000|151|30 minutes of air anywhere, even under water.
Grapple Gun|4500|152|Shoots a hook 100 m up, and helps with the climb: +2 steps.
Spearhook|11000|153|Fires a barbed line that pulls things in, or pulls the user out.
Clawhook|18000|153|Like a Spearhook, with a claw that grabs and lets go.
Web Launcher|21000|154|Shoots sticky thread up to 20 m to climb on or trap people.
Hydraulic Gauntlets|8000|152|Metal gloves that punch for d6.
Spring-Heeled Jacks|10000|153|Boots on springs. Half again as fast, +2 steps to jump, −1 step to balance.
Spark Bag|5000|154|Lights a grenade as it is drawn. Holds 5.`,
    Flying: `Wing Cloak|9000|153|An ordinary cloak that stiffens into a glider.
Flying Broomstick|25000|153|Carries one rider. Needs skill as a pilot.
Flying Carpet|55000|154|Carries up to 800 kg, and can hover.`,
    'For casters': `Potion, per force|100|155|One spell, for whoever drinks it. No roll and no drain.
Scroll, per force|200|155|Lets a caster use a spell they don’t know. Can be used again.
Spell tile, per force|200|155|Break it to cast the spell inside, with no drain. Used once.
Wand, per force and charge|200|156|Casts one spell without drain, until its charges run out.
Staff, per force and charge|500|155|Stores the caster’s own spells to use later without drain.
Spellbook, per force rating|100|155|Holds spells the caster can swap in with a few hours of study.
Expendable focus, per rating|200|154|A bonus to one casting, then it is gone. Rating 3 at most.
Spell focus, per rating|10000|155|A lasting bonus to one spell, 1 step for each rating.
School focus, per rating|50000|155|A lasting bonus to a whole school, 1 step for each rating.`}
}).flatMap(([cat, groups]) => Object.entries(groups).flatMap(([g, t]) => t.split('\n').map(l => { const [n, c, p, line] = l.split('|'); return {cat, g, n, c: +c, p: +p, line}; })));
