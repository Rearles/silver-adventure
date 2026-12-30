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
// [skill, page, what the group is, {weapon: [reaction, where it is accepted, one line]}]
const ARMS = [
  ['Blades', 158, 'Swords and knives. One-handed.', {
    Broadsword: ['h', 'an army', 'A big, heavy sword. Without Strength d8 it is 2 steps harder to use.'], Cutlass: ['w', 'an army', 'A short sword for soldiers and sailors.'], Dagger: ['b', '', 'A small stabbing knife, easy to hide.'],
    Rapier: ['w', 'an army', 'Long, thin and quick. A duelist’s sword, a little out of fashion.'], Saber: ['w', 'an army', 'A curved cavalry sword.'], Smallsword: ['b', '', 'The gentleman’s sword. A sign of rank as much as a weapon.']}],
  ['Pistols', 163, 'One-handed guns for close range. All of them ignore 2 steps of armor.', {
    'Belt Pistol': ['h', 'an army', 'The usual sidearm of officers and mercenaries.'], 'Horse Pistol': ['h', 'an army', 'Long and heavy, carried on a saddle.'], 'Pocket Pistol': ['w', '', 'Tiny. It fits a purse, a muff or a pocket.']}],
  ['Longarms', 163, 'Two-handed guns. All of them ignore 2 steps of armor.', {
    Blunderbuss: ['h', 'an army', 'Sprays shot: 2d8 to one target up close, d8 to three farther off, d4 to five at long range.'], Carbine: ['g', '', 'Short and light, for riders.'], Fusil: ['g', '', 'A light, accurate hunting gun.'], Musket: ['h', 'an army', 'The soldier’s gun. Too large to fire from horseback.']}],
  ['Clubs', 159, 'Blunt weapons that break bones.', {
    Club: ['c', '', 'A stout piece of wood, sometimes carved as a sign of rank.'], Hammer: ['b', '', 'Little more than a carpenter’s tool.'], Mace: ['h', '', 'A heavy metal head. Without Strength d8 it is 2 steps harder to use.'], Maul: ['c', '', 'A two-handed sledgehammer built for war.'],
    Sap: ['c', '', 'A small weighted bag for knocking people out without lasting harm.'], Warhammer: ['h', '', 'Made to crush armor.']}],
  ['Axes', 158, 'Chopping weapons, and good tools too.', {
    'Battle Axe': ['h', 'an army', 'A one-handed axe that is clearly not for wood.'], Greataxe: ['h', 'an army', 'A huge two-handed axe. People are afraid of it.'], Hatchet: ['c', 'the frontier', 'A small axe for brush and firewood.'], Pickaxe: ['c', 'a mine', 'Goes through armor as well as rock.'],
    "Pioneer's Axe": ['c', 'a forest', 'A plain woodcutter’s axe.'], Tomahawk: ['c', 'the frontier', 'Made for throwing. In the hand it is 1 step harder to use and does d4.'], 'War Pick': ['h', 'an army', 'A one-handed spike that ignores 3 steps of armor.']}],
  ['Polearms', 160, 'Long two-handed weapons that keep others at a distance.', {
    Bayonet: ['h', 'an army', 'Fits on a gun and turns it into a spear. Shooting is 1 step harder while it is on.'], Glaive: ['h', 'an army', 'A blade on a long pole, for strong arms.'], Halberd: ['h', 'an army', 'Axe, spear and hook in one. A guard’s badge of office.'], Lance: ['h', 'an army or a hunt', 'A rider’s spear.'],
    Spear: ['h', 'an army or a hunt', 'Old-fashioned, but still used against boars.'], Spontoon: ['h', 'an army', 'A short, often decorated spear that marks an officer.'], Quarterstaff: ['b', '', 'A plain staff. Use it as one long weapon or two quick ends.']}],
  ['Lashing Weapons', 159, 'Whips and chains, which can also trip people.', {
    Bullwhip: ['b', '', 'Hits anyone up to 3 m away, and can trip or disarm them.'], 'Weapon Chain': ['b', '', 'A weighted chain that trips people. Easy to hide under a coat.'], Flail: ['c', '', 'A spiked ball on a chain.']}],
  ['Thrown Weapons', 161, 'Range depends on Strength.', {
    Bolo: ['b', '', 'Weights on a cord. It tangles legs instead of wounding.'], Javelin: ['c', 'a hunt', 'A short throwing spear.'], Shuriken: ['c', '', 'A throwing star. The easiest weapon to hide.'], 'Throwing Knife': ['c', '', 'Balanced for throwing. It is 2 steps harder to use in the hand.']}],
  ['Projectile Weapons', 162, 'Bows, crossbows and slings.', {
    'Hand Crossbow': ['g', '', 'Tiny, and often used for poisoned darts.'], 'Heavy Crossbow': ['h', 'an army', 'Very strong, but takes 5 actions to load.'], 'Light Crossbow': ['g', '', 'Loads in a single action.'], 'Medium Crossbow': ['g', '', 'Takes 3 actions to load.'],
    Longbow: ['g', '', 'Not for riders. Without Strength d10 it is 4 steps harder to use.'], Shortbow: ['g', '', 'Works from horseback. Without Strength d8 it is 4 steps harder to use.'], Sling: ['b', '', 'Throws stones. Cheap and simple.']}],
  ['Heavy Weapons', 164, 'Guns too large for one person to carry about. Found on ships, walls and wagons.', {
    'Defense Repeater': ['h', 'an army', 'A crank-turned musket that fires up to 4 shots in one action.'], 'Shoulder Mortar': ['h', 'an army', 'Fires grenades. Without a support it is 2 steps harder to use.'], 'Swivel Gun': ['h', 'an army', 'A small cannon that sprays shot, from 2d12 up close to d6 far off.'], 'Wall Gun': ['h', 'an army', 'A giant musket that has to rest on something.']}],
  ['Grenades', 161, 'Thrown with Thrown Weapons. Highly illegal: showing one can mean jail.', {
    'Grenade, Acid': ['h', '', 'Splashes acid 2 m around: d2 damage a round for 8 rounds.'], 'Grenade, Explosive': ['h', '', 'A blast that weakens quickly with distance. Armor counts only half.'], 'Grenade, Flash': ['h', '', 'Blinds people within 6 m for a round.'], 'Grenade, Incendiary': ['h', '', 'Covers 2 m around in fire: d4 damage a round for 5 rounds.'],
    'Grenade, Smoke': ['h', '', 'A growing cloud that hides everything inside it.'], 'Grenade, Spherical Case': ['h', '', 'Shot that flies farther than a plain blast.'], 'Grenade, Thunder Bomb': ['h', '', 'A bang that deafens within 4 m and stuns up close.']}]
];
const ARMORWORDS = {
  'Armored Coat': ['Body', 'Looks like a greatcoat, with metal plates sewn inside. Covers arms and thighs as well, but it is heavy.'], 'Buff Coat': ['Body', 'A long coat of thick leather. It stops small cuts and hardly gets in the way.'], 'Brigandine Waistcoat': ['Body', 'A leather waistcoat with steel plates inside. Protection that still looks smart.'],
  'Plate Vest': ['Body', 'Solid plates worn like a waistcoat. Heavy, but it can pass for ordinary clothes.'], Cuirass: ['Body', 'A solid steel breastplate that halves what armor-piercing weapons ignore. Everyone can see it is for war.'],
  Buckler: ['Shield', 'A small plate held in the hand, for turning blows aside.'], Targe: ['Shield', 'A medium shield that covers the arm and body.'], Scutum: ['Shield', 'A very large shield that covers almost everything when held in place.'],
  'Leather Cap': ['Head', 'Better than nothing.'], 'Iron Hat': ['Head', 'A helmet covered in cloth, so it passes for an ordinary hat.'], Coif: ['Head', 'A hood of mail. It clinks, and makes it harder to see to the side.'], 'Steel Helmet': ['Head', 'A full helmet, often with a crest.'], 'Armored Goggles': ['Head', 'Protects the eyes, and can be worn under a hat.']
};
// Everything else: category, then group, then name|price|page|what it is.
const GOODS = Object.entries({
  'Everyday gear': {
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
  'Animals and vehicles': {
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
  'Magic and inventions': {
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
