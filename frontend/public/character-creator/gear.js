// What the gear of chapters 8 and 9 is, does and costs, told to the player who may buy it.
// Our own words, with the page to read. Names, numbers and prices match the ones in rules.js and in the other creator's list, and a test compares them.
// In every text, [Ride] is a link to that skill, {+1 Stealth} is what the steps do to your die, {STR} is your own die, and {139} is a page.
const REACT = {"b":["Nobody minds","People won’t think twice about it."],"w":["Watched","People keep an eye on whoever carries it."],"c":["Uneasy","People grow wary."],"h":["Hostile","People expect trouble, and guards interfere."],"g":["Hunting","Fine for a hunter, strange at a party."]};
// Weapons: skill, page, line, then for each its reaction, where it is ordinary, what it is, Conceal, why, more. Last, what is true of all of them.
const ARMS = [
  ["Blades", 158, "Swords and knives. One-handed.", {
    "Broadsword": ["h","an army","A big, straight, heavy sword for slashing. Its weight is what makes it hit as hard as a two-handed axe.",-3,"the blade is long, wide and stiff",""],
    "Cutlass": ["w","an army","A short, sturdy sword that both cuts and stabs. Soldiers and sailors carry it as a second weapon, because it still swings in a crowd or below deck.",-1,"it is short for a sword, but still a sword",""],
    "Dagger": ["b","","A small knife made for stabbing. It does little damage, and makes up for it by being light, cheap and easy to hide.",2,"it is small and thin enough for a boot or a sleeve",""],
    "Rapier": ["w","an army","Long, narrow and quick, made to stab rather than slash. It has gone out of fashion, and these days mostly duelists wear one, so the authorities watch whoever does.",-3,"the blade is very long",""],
    "Saber": ["w","an army","A curved sword for slashing, loved by cavalry because the curve lets it cut and pull free at a gallop. People see a soldier’s weapon and keep their distance.",-2,"the curve shows under a coat",""],
    "Smallsword": ["b","","The light, thin sword a gentleman wears. It came from the rapier, but it is seen as a sign of rank instead of a threat.",-1,"it is thin and light, but as long as a leg",""]
  }, "A blade has a grip for one hand only, so holding it with two adds nothing. {94}"],
  ["Pistols", 163, "One-handed guns for close range.", {
    "Belt Pistol": ["h","an army","The middle size, worn on the belt or in a holster. Officers and mercenaries like it because it hits well and is still handy.",2,"it lies flat against the body",""],
    "Horse Pistol": ["h","an army","Long and heavy, and usually carried on a saddle. Its large ball makes it the hardest hitter of the pistols, which suits cavalry, coach guards, pirates and highwaymen.",1,"it has no stock, though the barrel is long",""],
    "Pocket Pistol": ["w","","Tiny and light, for people who want protection without the look of a weapon. The small ball does less harm and doesn’t carry far.",4,"it was designed to vanish into a purse, a muff or a pocket",""]
  }, "A pistol fires once and then takes about 20 seconds to load, so many people carry two. {88} Rain, mud or a dirty barrel can stop it from firing at all. {91, 92} Once it is empty it still works as a club, using Pistols at 2 steps harder. {89}"],
  ["Longarms", 163, "Two-handed guns with a stock.", {
    "Blunderbuss": ["h","an army","A short gun with a wide mouth that sprays several balls at once.",-2,"it is short for a longarm, but thick","The spray. Close up, all the shot lands in one target for 2d8. Farther out it spreads: d8 to each of three people, then d4 to each of five. Beyond the first range it can’t be aimed at one part of the body.\nAt arm’s length. The barrel gets in the way, so shooting someone right beside you is 1 step harder. {89}"],
    "Carbine": ["g","","A short, light gun made for riders. It fires a heavy pistol ball, so it hits harder than a Fusil but doesn’t reach as far.",-2,"it is the shortest of the ordinary longarms","At arm’s length. The barrel gets in the way, so shooting someone right beside you is 1 step harder. {89}"],
    "Fusil": ["g","","A light and accurate hunting gun, also called a fowler. The smaller shot does less harm, but no other longarm here shoots as far.",-4,"the barrel is long","At arm’s length. The long barrel gets in the way, so shooting someone right beside you is 2 steps harder. {89}\nWith a Bayonet. It turns into a spear that reaches 1 m. {160}"],
    "Musket": ["h","an army","The ordinary soldier’s gun: large, powerful and too big to fire from a horse. Anyone who carries one out of uniform will be questioned.",-4,"it is almost as tall as the person who carries it","At arm’s length. The long barrel gets in the way, so shooting someone right beside you is 2 steps harder. {89}\nWith a Bayonet. It turns into a spear that reaches 1 m. {160}\nAs a club. Turned around, the heavy stock does d6 damage."]
  }, "A longarm fires once and then takes about 20 seconds to load. {88} Rain, mud or a dirty barrel can stop it from firing at all. {91, 92} In a fight up close it can be swung using Longarms at 2 steps harder. {89}"],
  ["Clubs", 159, "Blunt weapons that break bones.", {
    "Club": ["c","","A stout piece of wood, metal or stone. Some are carved to show rank.",0,"it is as long as an arm, but simple in shape",""],
    "Hammer": ["b","","Close to a carpenter’s tool, which is why nobody looks twice at it.",0,"it is small, but the head is an awkward shape",""],
    "Mace": ["h","","A massive metal club with ridges on its head. The ridges put all the force on a small spot, and that is what breaks through armor.",-3,"the head is large and heavy",""],
    "Maul": ["c","","A two-handed sledgehammer built to survive a battle. It hits as hard as a greataxe and crushes armor as well.","","",""],
    "Sap": ["c","","A small bag of sand or dirt. It gives way when it hits, so it knocks people out instead of breaking bones. Good for taking someone alive.",1,"it is only a small, soft bag",""],
    "Warhammer": ["h","","Between a carpenter’s hammer and a sledge. It was made to dent armor and crack skulls.",-3,"it is long and heavy at one end",""]
  }, "Blunt weapons do bludgeoning damage: half of it is a real wound, and the other half only stuns and heals quickly. {94}"],
  ["Axes", 158, "Chopping weapons, and good tools too.", {
    "Battle Axe": ["h","an army","A one-handed axe with a large blade. Nobody would mistake it for a tool.","","",""],
    "Greataxe": ["h","an army","A huge axe with two blades, swung with both hands. All that weight gives it its damage, and people are afraid of whoever carries it.","x","",""],
    "Hatchet": ["c","the frontier or a woodshop","A small axe for clearing brush. It is a tool first, so it does little damage.",-1,"it is short, but the head sticks out",""],
    "Pickaxe": ["c","a mine","Much like a miner’s pick. The point that breaks rock also goes through armor.",-3,"it is long, and the head is as wide as a chest",""],
    "Pioneer's Axe": ["c","a forest","A plain woodcutter’s axe. It fells trees and opens doors, and it hits just as hard in a fight.",-4,"the handle is long",""],
    "Tomahawk": ["c","the frontier","A small, light axe balanced for throwing.","","","Thrown. This is what it is made for: d6 damage, using the skill [Thrown Weapons]. {161}\nIn the hand. The balance is wrong for chopping, so with the skill [Axes] it does only d4 and is 1 step harder to use."],
    "War Pick": ["h","an army","A pick made for war, all metal and small enough for one hand. It does little damage, but nothing else in the hand goes through armor so well.","","",""]
  }, "An axe has to be swung, so it works best with Strength. {156}"],
  ["Polearms", 160, "Long two-handed weapons that keep others at a distance.", {
    "Bayonet": ["h","an army","A spike that fits over the muzzle of a gun and turns it into a spear, for when there is no time to load.","","","On a gun. On a Musket or a Fusil it reaches 1 m. On a shorter gun it has no reach. Fixing it takes 2 actions, and shooting is 1 step harder while it is on, because the gun is no longer balanced. {89, 160}\nBleeding. The wound keeps bleeding: 1 damage each round until someone treats it. {94}\nWithout the skill. Someone who has [Longarms] but not Polearms can use that at 2 steps harder. Held in the hand like a dagger, it uses [Blades] at 2 steps harder."],
    "Glaive": ["h","an army","A blade on a long pole. The length gives a strong arm more swing, and that is where the damage comes from.","x","",""],
    "Halberd": ["h","an army","An axe head, a spear point and a hook on one pole. For guards it is also a badge of office.","x","","Three tools in one. The axe side does d10 and the spear point d8. The hook trips people and pulls riders off their horses."],
    "Lance": ["h","an army or a hunt","A long spear for riders, who put the weight of the horse behind it.","x","",""],
    "Spear": ["h","an army or a hunt","A blade on a long pole. Armies find it old-fashioned, but hunters still trust it to keep a boar at a distance.","x","",""],
    "Spontoon": ["h","an army","A short, often richly decorated spear that shows who the officer is.","x","","Both ends. It can also be used as two quick weapons, with no reach. The first attack is then 4 steps harder and the second 6 steps harder. The blunt end bruises. {94, 160}"],
    "Quarterstaff": ["b","","A stout stick about 2 m long. To most people it is a walking stick, so it goes almost anywhere.","x","","Two ways to hold it. As one long weapon it reaches 1 m. With both ends it makes two quick attacks, the first 4 steps harder and the second 6 steps harder, and has no reach. Changing between them is free. {94, 160}"]
  }, "A polearm hits people before they can come close. That length is also why it is hard to carry around town and useless in a wrestling match. {94, 160}"],
  ["Lashing Weapons", 159, "Whips and chains, which can also trip people.", {
    "Bullwhip": ["b","","A long leather whip. It hardly wounds anyone, but it controls a fight from a distance.",3,"it coils up under a coat or in a bag","Anywhere in reach. It hits people right beside you and up to 3 m away, with no penalty.\nTrip, pull or disarm. You aim for a foot, a neck or a weapon hand. If that hits, you wrestle with the skill Lashing Weapons instead of Grappling, from a safe distance."],
    "Weapon Chain": ["b","","A chain with a weight on one end.",1,"it folds up under a coat or in a bag, though it is heavy and clinks","Trip. You aim for a foot. If that hits, you wrestle with the skill Lashing Weapons instead of Grappling to bring the other person down."],
    "Flail": ["c","","A spiked ball on a chain, fixed to a handle. The ball picks up speed as it swings, so it does much more damage than the other two.","","",""]
  }, "The loose part whips around and builds up speed, so practice counts for more here than strength."],
  ["Thrown Weapons", 161, "How far they fly depends on Strength.", {
    "Bolo": ["b","","Weights on a cord, thrown to wrap around someone’s legs. It does no damage. It stops a runaway.","","","Tripping. If it hits, you make a free wrestling roll with the skill Thrown Weapons instead of Grappling. If you win, the other person falls down."],
    "Javelin": ["c","a hunt","A short spear made for throwing. It is heavier than a knife, so it does the most damage of the thrown weapons, and it is balanced to fly twice as far.",-2,"it is as long as a short spear",""],
    "Shuriken": ["c","","A small, flat metal star with many points.",4,"it is flat and hardly bigger than a coin",""],
    "Throwing Knife": ["c","","A dagger with its weight moved so that it flies straight.",3,"it is small, flat and light","In the hand. The balance that makes it fly well makes it a poor dagger: it uses the skill [Blades] at 2 steps harder."]
  }, "Throwing takes 2 actions: one to draw and one to throw. {93}"],
  ["Projectile Weapons", 162, "Bows, crossbows and slings.", {
    "Hand Crossbow": ["g","","A tiny crossbow on a pistol grip. It does little damage by itself and is mostly used for poisoned darts.","","",""],
    "Heavy Crossbow": ["h","an army","A massive crossbow with a steel bow and a winch.",-4,"it is wide, heavy and all corners","Slow to load. The string is too strong to pull by hand, so winding it takes 5 actions. That same strength is why it hits so hard and goes through armor.\nAt arm’s length. It is long, so shooting someone right beside you is 2 steps harder. {89}"],
    "Light Crossbow": ["g","","A crossbow that can be drawn by hand.",-4,"the bow across the front is wide","Quick to load. It takes a single action, but the weaker string also means less damage.\nAt arm’s length. Shooting someone right beside you is 1 step harder. {89}"],
    "Medium Crossbow": ["g","","An old-fashioned crossbow with an iron lever to pull the string back.",-4,"the bow across the front is wide","Loading. The lever takes 3 actions. The stronger string is what lets it go through some armor.\nAt arm’s length. Shooting someone right beside you is 1 step harder. {89}"],
    "Longbow": ["g","","A very large bow. All its force comes from the arms that draw it.",-4,"it is as tall as a person","On foot only. It is too long to use on a horse.\nAt arm’s length. Shooting someone right beside you is 1 step harder. {89}"],
    "Shortbow": ["g","","A smaller bow that can also be used from the saddle.",-3,"it is long and can’t be folded","At arm’s length. Shooting someone right beside you is 1 step harder. {89}"],
    "Sling": ["b","","A pouch on two cords. Whirling it around gives a plain stone enough speed to hurt.","","",""]
  }, "These make no bang and no smoke, but wind and distance bother them twice as much as they bother a gun. Unless loading takes longer, each shot takes 2 actions: one to get ready and one to shoot. {92}"],
  ["Heavy Weapons", 164, "Guns too large for one person to carry about. Found on ships, walls and wagons.", {
    "Defense Repeater": ["h","an army","A large musket with a crank that keeps firing as long as someone turns it. It is meant to hold a wall or a ship against many people.","x","","Up to 4 shots in one action. Aimed at one spot, each shot after the first makes the attack 1 step harder, but a hit rolls d10 for every shot fired. Sprayed wide, you roll once for each shot and keep the best, and a hit does d10.\nReloading. Changing the cylinder takes 6 actions, so many crews keep spare ones loaded."],
    "Shoulder Mortar": ["h","an army","A short, fat barrel on a musket stock. It throws a grenade much farther than an arm can.",-4,"the barrel is short, but very thick","Needs a support. It kicks hard. Unless its hook rests on a wall or something as firm, it is 2 steps harder to use.\nWhat it does. The damage is that of the grenade, which is bought separately. Fired straight at one person, the grenade also hits for d12 before it explodes."],
    "Swivel Gun": ["h","an army","A small cannon on a pivot, like a giant blunderbuss.","x","","Grapeshot. Many small balls spread as they fly: 2d12 to one target up close, d12 to each of three farther out, and d6 to each of five at long range.\nSolid shot. A single ball does 2d8 and is accurate up to 40 m."],
    "Wall Gun": ["h","an army","A musket made too big for a person. It is used from fortress walls, and sometimes for hunting elephants.","x","","Needs a support. It is so heavy that a human-sized person who fires it without one is 4 steps worse. Someone much larger, with Strength of at least d12+d6, can use it like a musket.\nAt arm’s length. Shooting someone right beside you is 3 steps harder. {89}"]
  }, "These are meant for a crew and a fixed place, so they suit a guard post, a ship or a war wagon better than one person."],
  ["Grenades", 161, "Thrown with the skill Thrown Weapons. Highly illegal: showing one can mean jail.", {
    "Grenade, Acid": ["h","","A glass or clay jar of acid with a small charge that bursts it.",0,"it is a fist-sized ball","What it does. Everyone within 2 m takes d2 damage a round for 8 rounds, unless they wash it off. It is weak at first and adds up."],
    "Grenade, Explosive": ["h","","An iron ball packed with gunpowder. The blast itself does the harm.",0,"it is a fist-sized ball","What it does. 2d12 to anyone in the same spot or right beside it. A blast fades fast, so every meter farther away is 4 steps less damage.\nArmor. It protects only half as well, because a blast comes from all sides."],
    "Grenade, Flash": ["h","","Packed with magnesium, which burns with a blinding white light.",0,"it is a fist-sized ball","What it does. Everyone within 6 m must save with Quickness or be blind for 1 round. Within 2 m it also stuns for d6, and anyone in the same spot is burned for d6 more."],
    "Grenade, Incendiary": ["h","","Bursts into liquid fire, to drive people out of a place.",0,"it is a fist-sized ball","What it does. Everything within 2 m burns for d4 damage a round for 5 rounds, or until someone puts it out."],
    "Grenade, Smoke": ["h","","Makes a cloud to escape through or attack from. It harms nobody.",0,"it is a fist-sized ball","What it does. The cloud grows 3 m a round for 10 rounds and drifts with the wind. Nobody can see through it. Inside, someone 1 m away is 4 steps harder to hit or notice, at 2 m it is 6 steps, and beyond that 8. {88, 162}"],
    "Grenade, Spherical Case": ["h","","An iron shell packed with lead shot, so that it harms people farther away.",0,"it is a fist-sized ball","What it does. 2d12 to anyone in the same spot or right beside it. The shot keeps its force better than a blast, so every meter farther away is only 2 steps less damage. {162}"],
    "Grenade, Thunder Bomb": ["h","","All noise. It is made to stun a room, not to kill.",0,"it is a fist-sized ball","What it does. Everyone within 4 m must save with Toughness and Quickness or be deaf for d4 rounds. Within 2 m it also stuns for d6, and anyone in the same spot loses an action. {162}"]
  }, "Using a grenade takes 3 actions: get it ready, light it, throw it. It has to be thrown in the turn it is lit. They roll against the distance in meters, and a miss lands somewhere nearby. {91}"]
];
// Armor: where it is worn, what it is, how it passes for clothes, why it slows you down, more.
const ARMORWORDS = {
  "Armored Coat": ["Body","It looks like a greatcoat, with metal plates and rings sewn inside. It covers the arms and thighs as well as the body.","It passes for an ordinary greatcoat","all that metal hangs from the shoulders",""],
  "Buff Coat": ["Body","A long coat of thick, rough leather. It turns aside small cuts and glancing shots, and no more than that. It covers the arms, body and thighs.","","thick leather is a little stiff",""],
  "Brigandine Waistcoat": ["Body","A leather waistcoat with small steel plates riveted inside. Gentlemen like it, because it protects well and still looks smart.","The plates are on the inside","even small plates are stiffer than cloth",""],
  "Plate Vest": ["Body","Solid metal plates, worn like a waistcoat. It is cheap for what it stops, because it is heavy and clumsy.","It is cut to look like an ordinary waistcoat","solid plates don’t bend",""],
  "Cuirass": ["Body","A breastplate shaped from one solid piece of steel. It covers the chest and back.","Everybody knows a breastplate when they see one, so it takes a lot of covering up","a solid shell doesn’t bend at all","Against AP. There are no gaps between plates, so a weapon’s AP counts only half. The AP of spells still counts in full."],
  "Buckler": ["Shield","A small plate held in the hand. It knocks blows aside, and teeth out.","","","Too small to hide behind. Unlike the larger shields, it can’t be set against one side of the fight."],
  "Targe": ["Shield","A shield of medium size, strapped to the arm. It protects the body and that arm.","","it is an arm’s weight to carry around",""],
  "Scutum": ["Shield","A very large shield. Set in front of you, it covers everything from just below the eyes to the ankles.","","it is as heavy as a child and bumps into everything",""],
  "Leather Cap": ["Head","A plain cap of hard leather. Better than nothing.","","",""],
  "Iron Hat": ["Head","An iron helmet in the shape of a hat, covered with cloth.","It passes for an ordinary hat","",""],
  "Coif": ["Head","A hood of metal rings. It clinks, and blocks the view to the sides.","","it clinks and blocks part of your view",""],
  "Steel Helmet": ["Head","A full metal helmet, often with a crest over the top.","","it covers the ears and most of the view",""],
  "Armored Goggles": ["Head","Heavy goggles with round, bulletproof lenses. Hardened glass is hard to make, so they cost a lot.","","they are heavy and narrow the view","With other headgear. They fit under any hat or helmet, and the penalties add up."]
};
const ARMORALL = "Several pieces can be worn together to protect more of the body, but not two on the same place. They then take the worst penalty of each, Dexterity is held back 1 step more, and all the extra drain adds up. {172}";
// Everything else: category, then group, then name|price|page|what it is.
const GOODS = Object.entries({
  "Everyday Gear": {
    "Kits and tools": `Adventurer's Kit|500|142|A pack of basics: blanket, rope, torches, food and so on. When you need something simple, ask the GM if it is in there. Saves a lot of bookkeeping.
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
    "Camp and travel": `Bedroll|5|143|+1 step against the weather while asleep.
Blanket|2|143|+1 step against cold.
Tent|10|150|Shelter for two people.
Cot|20|145|A folding bed that keeps you off the ground.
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
    "Bags and holders": `Knapsack|4|146|A backpack for up to 20 kg.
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
    "Light and fire": `Lantern|10|146|Steady light, with a shutter to hide it. Burns oil.
Torch|0.5|150|Bright light for an hour.
Candle|0.1|144|A dim light that wind and rain put out.
Candle Lantern|20|144|Keeps a candle safe from wind and rain.
Oil Lamp|50|147|Good light for a room.
Oil, 1 hour|10|147|Fuel for a lantern. Spilled, it is slippery, and it burns.
Flint and Steel|0.3|145|Lights a torch in 1 action, a lantern in 3.
Matches|3|152|A box of 10. +1 step to light a fire.`,
    "Writing and seals": `Journal|50|146|A blank leather book of 100 pages.
Paper|1|147|One sheet.
Ink|20|146|A vial of black ink.
Inkpen|4|146|A metal nib that lasts.
Quill|0.3|148|A feather pen. Cheap, but it wears out.
Chalk|0.5|144|Marks almost anything. +1 step to keep a grip.
Sealing Wax|8|149|Closes a letter.
Seal, Official|46|149|Marks a document as approved by its owner.
Signet Ring|56|149|A seal worn as a ring. A letter from a house carries its mark.
Wax Blank|130|150|Takes a copy of a key or a seal, to forge later.`,
    "Seeing and measuring": `Spyglass|2000|150|+2 steps to see things far away.
Magnifying Glass|500|147|+2 steps to notice something very small.
Mirror|35|147|Check your looks, or look around a corner.
Ear Trumpet|20|145|+1 step to hear, even through a door.
Pocket Watch|600|148|Keeps good time, and shows that you can afford one.
Hourglass|100|146|Measures a fixed time.
Merchant's Scale|50|147|+1 step to judge value and spot false coins.
Thermometer|15|150|Shows the temperature.
Magnet|5|146|Holds up to 1 kg, and finds iron.
Whistle|6|150|One loud note, good for simple signals.
Signal Horn|15|149|Can be heard 2 km away over a battle.`,
    "Tricks and trouble": `Disguise Kit|5|145|+1 step to disguise, after 15 minutes of work.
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
    "For weapons": `Concealed Sheath|200|145|+1 step to hide one dagger or pocket pistol.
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
Telescopic Scope, per rating|1150|167|Each rating removes 1 step of range penalty.`
  },
  "Clothing": {
    "Everyday": `Worker's Outfit|10|178|Plain and practical. What the working class wears.
Common Attire|30|178|A coat and waistcoat, or a jacket and petticoats. What most people wear.
Fancy Suit|100|178|Good cloth in the latest cut. Expected of people with money.
Opulent Threads|1000|178|Silk, lace and gold thread. Expected at court.`,
    "Weather and hiding": `Greatcoat or cloak|100|178|+1 step against cold and rain, and it hides what is under it.
Longcoat|50|178|Things under it are half again as easy to hide.
Oilskins|200|178|+2 steps against rain and spray.
Arctic Outfit|500|178|+2 steps against great cold.
Desert Outfit|100|178|+1 step against great heat.`
  },
  "Animals and Vehicles": {
    "Riding animals": `Racing Horse|1000|185|Sleek and fast: +1 step to Quickness and Dexterity.
War Horse|1100|185|Large, tough and not afraid of battle.
Pony|400|185|For gnomes, goblins, sprites and dwarves. A little weaker than a horse.
Dromedary Camel|700|186|One hump. Weeks without water, and good in great heat.
Bactrian Camel|800|186|Two humps. Weeks without water, and good in great cold.
Forest Elephant|3000|186|Smaller, quicker and angrier. Room for a driver and one rider.
Bush Elephant|6000|186|Carries a driver and a howdah for four.
Mammoth|10000|186|Stronger still, and at home in the snow.`,
    "Working animals": `Work Horse|600|185|The ordinary horse.
Draft Horse|700|185|Heavy and strong, but slower. Pulls coaches and wagons.
Mule|350|185|Small, slower and very stubborn.
Oxen|500|186|Slow and strong. Lives on grass.
Yak|700|186|An ox for high, cold places. It can be ridden.`,
    "Riding gear": `Saddle|100|187|Without one, riding is 3 steps harder.
Bit and Bridle|10|186|+1 step to steer an animal.
Riding Crop|10|187|+1 step to control speed. Doesn’t add to the bridle.
Harness|90|186|Lets an animal pull a load or a vehicle.
Pack Saddle|100|187|For loads instead of a rider. A horse carries 100 kg.
Saddlebags|10|187|Room for 20 kg behind the saddle.
Saddle Holsters|10|187|For pistols or a carbine. Up to four on one saddle.
Howdah, 1 person|200|186|A covered seat for a camel or an elephant.
Howdah, 4 person|2000|186|A covered cabin for four on a large elephant.`,
    "Vehicles": `Cab|1000|187|A light two-wheeled carriage. A driver and three passengers.
Carriage|3200|187|Four sit inside in comfort. Needs 2 or 4 horses, bought separately.
Stagecoach|5000|188|Nine to twelve people inside. Needs 4 to 8 horses.
Cart|400|187|Two wheels, for small loads. One or two horses.
Wagon|600|188|Four wheels, for heavy loads. Two or more animals.
Tachanka|3000|188|A war wagon with room for one heavy weapon and a crew of three.
Clockwork Curricle|15000|187|A sporting carriage for two, driven by clockwork and steam. Very fast.
Iron Horse|12000|188|A steam engine that pulls like four horses.
Steam Carriage|20000|188|Ten passengers, no horses. Needs a driver, a stoker, coal and water.`
  },
  "Magic and Inventions": {
    "Alchemy": `Acid Flask|35|151|Thrown, d2 a round for 4 rounds. It also eats through small things.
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
    "Machines": `Automated Lockpick, per rating|600|151|Picks locks for someone who can’t. 1 step of skill for each rating, up to 5.
Gas Mask|2000|152|Protects from poison in the air. The filter lasts a day.
Atmospheric Apparatus|8000|151|30 minutes of air anywhere, even under water.
Grapple Gun|4500|152|Shoots a hook 100 m up, and helps with the climb: +2 steps.
Spearhook|11000|153|Fires a barbed line that pulls things in, or pulls the user out.
Clawhook|18000|153|Like a Spearhook, with a claw that grabs and lets go.
Web Launcher|21000|154|Shoots sticky thread up to 20 m to climb on or trap people.
Hydraulic Gauntlets|8000|152|Metal gloves that punch for d6.
Spring-Heeled Jacks|10000|153|Boots on springs. Half again as fast, +2 steps to jump, −1 step to balance.
Spark Bag|5000|154|Lights a grenade as it is drawn. Holds 5.`,
    "Flying": `Wing Cloak|9000|153|An ordinary cloak that stiffens into a glider.
Flying Broomstick|25000|153|Carries one rider. Needs skill as a pilot.
Flying Carpet|55000|154|Carries up to 800 kg, and can hover.`,
    "For casters": `Potion, per force|100|155|One spell, for whoever drinks it. No roll and no drain.
Scroll, per force|200|155|Lets a caster use a spell they don’t know. Can be used again.
Spell tile, per force|200|155|Break it to cast the spell inside, with no drain. Used once.
Wand, per force and charge|200|156|Casts one spell without drain, until its charges run out.
Staff, per force and charge|500|155|Stores the caster’s own spells to use later without drain.
Spellbook, per force rating|100|155|Holds spells the caster can swap in with a few hours of study.
Expendable focus, per rating|200|154|A bonus to one casting, then it is gone. Rating 3 at most.
Spell focus, per rating|10000|155|A lasting bonus to one spell, 1 step for each rating.
School focus, per rating|50000|155|A lasting bonus to a whole school, 1 step for each rating.`
  }
}).flatMap(([cat, groups]) => Object.entries(groups).flatMap(([g, t]) => t.split('\n').map(l => { const [n, c, p, line] = l.split('|'); return {cat, g, n, c: +c, p: +p, line}; })));
// What each of them does in play. An item, then its lines.
const MORE = Object.fromEntries(`
Adventurer's Kit
In play. It stands for all the small things a traveler would pack. When one of them is needed, the GM decides if it is inside, so nobody has to write down every candle.

Lockpick
In play. Picking a lock is a roll with [Mechanics]. Without proper picks, a hatpin or a bit of wire will do, but that is 2 steps harder, because it bends and slips.

Crowbar
In play. It adds leverage, so prying open a crate or a door is 1 step easier.
As a weapon. It works as a d4 club. It wasn’t made for that, so it is 2 steps harder to use than a real one. {91}

Drill
In play. Turned by hand. With the right bit it makes a neat hole to look through, listen at or put a hook in. A quiet way in, but a slow one.

Saw
In play. It is made for wood, but with time it also gets through bolts and bars. Each roll with [Mechanics] is how much damage the bar takes.

Glass Cutter
In play. A diamond scratches the glass, and a tap with the ball at the other end breaks it along that line. Far quieter than a rock.
Do it right. The glass has to be oiled first, or the cut is 1 step harder. Flypaper keeps the pieces from falling.

Smithing Hammer
In play. No smith can work without one.
As a weapon. A d4 club. It is a tool, so against people it is 2 steps harder to use. Against objects and machines it is as good as a weapon. {91, 150}

Sledge Hammer
In play. The weight does the work: smashing a door or a chest is 1 step easier.
As a weapon. A d8 club for two hands. It is a tool, so against people it is 2 steps harder to use. {91, 149}

Shovel, Entrenching
In play. Smaller than a farmer’s shovel, so a soldier can carry it all day. It digs trenches, graves and treasure.

Mining Pickaxe
In play. Nobody can mine rock without one.
As a weapon. It does d6, but it wasn’t made for fighting, so it is 2 steps harder to use. The Pickaxe under Weapons was. {91, 147}
Hiding it. Conceal −3. It is long and heavy, so your Stealth die counts as 3 steps lower when someone looks for it. {139}

Block and Tackle
In play. Pulleys spread a weight over more rope, so whoever pulls has 2 steps more Strength. You have Strength {STR}, which would count as {STR+2}.
Setting it up. It takes a roll with [Mechanics], and rope, which is bought separately.

Wire Cutters
In play. They snip wire without the noise of breaking it, which matters when the wire is part of an alarm or a trap.

Wire
In play. A knife or brute force won’t break it, but wire cutters will. It carries heat and electricity, so it is useful for traps and machines. The price is for 1 m.

Glue
In play. Heat it, spread it, and press the parts together for a minute. Steam loosens it again, because it dissolves in water. That is also how a sealed envelope can be opened.

Sewing Needle
In play. For mending clothes, or for sewing a hidden pocket into a coat.

Bedroll
In play. It holds in warmth while you sleep, so rolls to survive the weather are 1 step easier.
Packing. Gear can be rolled up inside it, and a knapsack or saddlebag then holds 5 kg more.

Blanket
In play. Wool holds in warmth, so rolls to survive the cold are 1 step easier. Together with a bedroll that makes 3 steps, because the blanket then counts double.

Tent
In play. It keeps off the worst of the weather for two people. Four goblins, gnomes or sprites fit, or a single minotaur or sasquatch with their feet pulled in.

Cot
In play. It keeps you 20 cm off the ground, away from water and crawling things. At 15 kg it is something for a camp, not for a backpack.

Hammock
In play. It needs two trees or posts, and nothing on the ground can crawl in. Sailors use them because they take up no room and swing with the ship.

Canvas Tarp
In play. 4 square meters of heavy cloth. Water runs off it for a while, and oil or wax makes that last longer.

Canteen
In play. It holds a day’s sips, not a day’s water, so on a long march through dry country more than one is wise.

Pot
In play. For cooking over a fire. A meal for one or two people.

Cauldron
In play. Cast iron, treated so that chemicals don’t eat it. That makes it as good for brewing as for soup. It holds 4 to 5 liters.

Rope, hemp, 10m
In play. The cheap kind. It is heavy at 10 kg, and 2 points of damage cut it through.

Rope, silk, 10m
In play. It weighs 2 kg instead of 10 and takes 5 points of damage before it breaks. Silk threads are thin and very strong.

Rope, aetherite, 10m
In play. It takes 10 points of damage before it breaks. Magic runs along it the way electricity runs along a wire, so a mage may think of clever uses. The GM decides what works.

Grappling Hook
In play. A hook with several points on a rope. You throw it with the skill [Thrown Weapons], and it flies about as many meters as your Strength: {STRM} m for you, and farther with a harder roll.

Piton
In play. Hammered into rock, one easily holds a person. A climber sets them on the way up, so that a fall is short.

3m Ladder, wood
In play. An easy way up, but at 10 kg and 3 m long everybody sees it coming.

5m Ladder, rope
In play. Once its hooks hold at the top, a climb is 4 steps easier: {+4 Athletics}. Someone has to get up there first to hang it.

Pole
In play. 2 m long. It pokes at a floor before anyone walks on it, and lets a trap go off at a distance.

Twine
In play. For parcels, light loads and trip lines. It is easy to cut, and a strong pull breaks it.

Wooden Stake
In play. It holds a tent, keeps a door shut, or ends a vampire.

Parachute
In play. The silk catches the air, so you come down at 6 m per second instead of falling freely. If the landing goes wrong, it costs only 3 damage.
Weight. 14 kg of silk in a backpack. Nobody carries it by accident.

Air Bladder
In play. You breathe out, then take one more lungful from the bag, so you last twice as long under water or in a room full of gas.

Barometer
In play. The weight of the air changes before the weather does, and it drops the higher you go. Rolls to guess the weather or the height are 1 step easier.

Compass
In play. The needle always points north, so it is harder to get lost: {+1 Navigation}. Strong magnets confuse it, which also makes it good for finding magnets.

Sextant
In play. It measures the height of the sun or a star to work out how far north or south you are: {+2 Navigation}.
Only for the trained. Reading it takes knowledge, so nobody without [Navigation] can use it at all.

Knapsack
In play. A stiff bag on two shoulder straps, so the weight sits on the back and both hands stay free. It keeps out the rain.

Haversack
In play. It hangs at the side from one strap, so things are quicker to reach than in a knapsack, but it holds only half as much.

Bag (Large)
In play. Held in the hand. More than 10 kg tears it.

Bag (Small)
In play. Held in the hand. More than 5 kg tears it.

Waterproof Bag
In play. Leather soaked in wax and oil. It keeps powder, papers and dry socks safe on a boat or in the rain.

Belt Pouch
In play. It holds 1 kg on the belt, so a vial or a key is at hand without digging through a backpack.

Map Case
In play. A closed tube on a strap. Scrolls and maps stay dry and flat inside, and other thin things fit as well.

Bottle
In play. The cork closes it tightly, so nothing leaks and nothing spoils.

Flask
In play. Larger than a vial, with a stopper. It is easy enough to hide: {+1 Stealth}. {139}

Hip Flask
In play. It is flat and curved to follow the body, and that is why it is easy to hide: {+1 Stealth}. It holds 200 ml, and not only of brandy.

Jug
In play. It holds up to 4 liters, and then weighs 8 kg. Something for a table or a cart.

Vial
In play. Glass that hardly anything eats through, so alchemists keep their liquids in it. It is small and easy to hide: {+2 Stealth}. {139}

Chain
In play. As strong as the metal it is made of. It can do most of what a rope does, but it is heavy and it rattles. The price is for 3 m.

Padlock
In play. Without the key, someone needs a roll of 10 or more with [Mechanics] to open it. Better locks cost more.

Lantern
In play. The best of the lights for travel, because glass keeps out wind and rain. It takes away 3 steps of darkness within 3 m, 2 steps within 6 m and 1 step within 12 m.
The shutter. Closing it hides the light in an instant without putting out the flame, so it is ready again when you need it.
Upkeep. Lighting it takes 2 or 3 actions, and it burns 100 ml of oil an hour. {145, 146}

Torch
In play. Cheap, bright and quick: one action to light. It takes away 3 steps of darkness within 2 m, 2 steps within 5 m and 1 step within 10 m. It is gone after an hour.
The catch. Putting it out takes 3 actions, or 1 with water, and everybody sees it coming.

Candle
In play. A weak light: it takes away 2 steps of darkness right where it stands and 1 step within 3 m. Wind and rain put it out, and others can see it from much farther away than it shines.

Candle Lantern
In play. It gives no more light than the candle inside. What it adds is a roof and glass, so the wind doesn’t blow the candle out.

Oil Lamp
In play. For a desk or a room. It takes away 2 steps of darkness within 2 m and 1 step within 5 m, and it burns 100 ml of oil an hour.

Oil, 1 hour
In play. Feeds a lantern or a lamp for an hour.
Spilled. It covers 1 square meter. Whoever crosses it rolls two Dexterity dice and needs an 8, or they slip and fall. Lit, it burns everyone standing in it for d4.

Flint and Steel
In play. It throws sparks. That is enough for an oily torch in 1 action, but a lantern or a campfire takes 3.

Matches
In play. They light by rubbing, so making a fire is easier: {+1 Wilderness}. The box is tiny. {139, 152}

Journal
In play. 100 blank pages for a diary, accounts or notes that somebody else may want to read.

Paper
In play. One sheet, easy to fold and to hide: {+3 Stealth}. {139}

Ink
In play. Black. Other colors cost more. It needs a pen or a quill.

Inkpen
In play. A metal point on a wooden handle. It lasts, where a quill has to be cut again.

Quill
In play. A feather cut to a point. It writes well but wears out quickly.

Chalk
In play. It writes on stone, wood, metal and cloth, for marking the way or leaving a sign. Water washes it off.
For grip. Rubbed on the hands it soaks up sweat, so holding on to something is 1 step easier. It leaves white handprints on everything you touch.

Sealing Wax
In play. Melted onto a letter and pressed with a seal, it shows if anyone has opened it.

Seal, Official
In play. Its mark in the wax says that whoever holds the seal has approved the paper. That makes it valuable to the owner, and to anyone who can steal it.

Signet Ring
In play. The mark in the wax shows who sent the letter. For someone from a noble house it is a signature worn on the finger.

Wax Blank
In play. Press a key or a seal into the wax for 12 seconds and it keeps the shape, so a copy can be made later. A key needs both sides.
Trouble. There is no honest reason to carry one, so they are mostly illegal.

Spyglass
In play. The lenses make far things look twice as large: {+2 Perception}, but only for spotting something at a distance.

Magnifying Glass
In play. It makes close things look twice as large, so small print, scratches and stitches give themselves away: {+2 Perception}. It does nothing at a distance.

Mirror
In play. Polished steel, so it doesn’t break. You can look around a corner without putting your head there.

Ear Trumpet
In play. The cone gathers sound: {+1 Perception} for hearing whatever you point it at. The wide end against a door or a wall lets you listen to the other side.

Pocket Watch
In play. It keeps time as long as it is wound, which matters when several people have to act at the same moment. A watch also shows that its owner has money.

Hourglass
In play. The sand runs for a fixed time, anything from a few seconds to an hour. Ships use half-hour glasses for the watch.

Merchant's Scale
In play. A false coin or a fake jewel often has the wrong weight, so judging value is easier: {+1 Market}.

Thermometer
In play. The mercury rises with the heat. Useful for alchemy, and for a fever.

Magnet
In play. It finds iron, picks up keys that are out of reach, and holds up to 1 kg.

Whistle
In play. One sharp note that carries a long way. A few blasts agreed on beforehand can say most of what a watchman needs.

Signal Horn
In play. Its clear notes cut through the noise of a battle 2 km away, so officers use it for orders such as advance or fall back.

Disguise Kit
In play. Paint, wigs and other things from the theater: {+1 Deceit} for passing as somebody else. It takes 15 minutes to put on.

Skeleton Key
In play. A key with most of it filed away, so it slips past the parts of a lock that stop a wrong key. You roll d2 and Intelligence, whatever your skill.
If it fails. Nothing is lost. It doesn’t set off a trap in the lock, and you can still pick it.

Caltrops
In play. Four iron points, so one always sticks up. Whoever steps on them takes d4 damage to the foot, and a hurt leg is 2 steps worse until it is healed. A bag covers 4 square meters. {87, 143}

Marbles
In play. Spread out, they cover 5 square meters. Anyone who steps there needs a roll of 12 or more with Acrobatics and Dexterity, or they fall.
Other uses. One marble shows if a floor slopes or how deep a hole is, and draws a guard around a corner.

Flypaper
In play. It catches flies. Stuck to a window before it is broken, it holds the pieces, so nothing falls and makes a noise.

Powder Dust
In play. In the air it shows drafts, and the outline of someone invisible. On the floor it shows who walked there.
In the eyes. Blown into someone’s face, it blinds them for a moment unless they react in time.

Manacles
In play. On the wrists, anything that needs the arms is 2 steps harder, such as aiming or swinging a sword. On the ankles, moving is 2 steps harder.

Earplugs
In play. Loud noise can’t deafen you as easily: that is 1 step easier to resist. Quiet sounds are lost as well: {-1 Perception} for hearing. A thunder bomb is a good reason to wear them.

Perfume
In play. The right scent leaves a good impression: {+1 Interaction}. The wrong one for the company makes it 1 step harder instead.

Brass Knuckles
In play. A bare fist does d4 that only stuns. With these, half of that is a real wound. Someone who is already a hard hitter does d6. {94}
Skill. You punch with [Unarmed].

Folding Knife
In play. A small dagger that does d4 damage, with the skill [Blades].
Hiding it. The blade folds into the handle, so it is half as long and looks harmless: {+2 Stealth}. If you are patted down, it is only half of that. {139, 145}

Concealed Sheath
In play. Strapped to a wrist, an ankle or the waist, where people don’t look: {+1 Stealth} for hiding what is in it. This adds to the weapon’s own Conceal.
The catch. It is made for one particular dagger or small pistol, and it can’t be a quick draw holster as well.

Quick Draw Holster
In play. Drawing a weapon takes an action. From this holster it is free, so you can draw and attack at once.
Fast enough? It needs Quickness d8 for a small weapon and d10 for a one-handed one. You have Quickness {QUI}. It is made for one particular weapon.

Weapon Cord
In play. It ties the weapon to the wrist. If someone knocks it out of your hand, you have it back with one action and don’t have to bend down for it.

Bandolier
In play. A wide belt across the chest, so everything is within reach. It holds 8 things the size of a pistol, or 60 paper cartridges, and one large item on the hip.
A second one. It gets in the way of the first, so it holds only 4 such things or 40 cartridges.

Cartridge Box, Waist, 18
In play. Paper cartridges stand in drilled holes, dry and ready. You can wear one of these and two shoulder boxes.

Cartridge Box, Shoulder, 26
In play. Paper cartridges stand in drilled holes, dry and ready. You can wear two shoulder boxes and one on the waist.

Cartridge Box, Shoulder, 36
In play. Paper cartridges stand in drilled holes, dry and ready. You can wear two shoulder boxes and one on the waist.

Cartridge Wallet
In play. It keeps loaded breech cartridges in order, so that reloading a modern gun goes quickly.

Breech cartridge
In play. An iron cartridge with powder and shot already inside, for guns that open at the back. Having spares loaded beforehand saves time in a fight, and they can be filled again.

Powder Horn
In play. It holds powder for 20 shots, and horn makes no sparks.
As a bomb. Lit with a fuse and thrown, it explodes like an Explosive Grenade, but for d8.

Quiver
In play. It keeps arrows dry and close. You can carry three: one on the back and one on each hip.

Telescopic Scope, per rating
In play. It brings the target closer to the eye. Shooting far is harder by 2, 4 or 6 steps, and every rating takes away 1 of those. You have to spend an action on taking aim first. {92, 167}

Worker's Outfit
In play. Long trousers and a short jacket mark the working class. Nobody notices one more worker, and a tradesman dressed for the job is trusted to know it.

Common Attire
In play. The coat, waistcoat and knee breeches of the middle class, or a jacket, stays and petticoats. Servants, soldiers and shopkeepers dress like this too, so it fits in nearly everywhere.

Fancy Suit
In play. Fine cloth, polished buttons and lace. Someone with a Classy lifestyle is expected to dress like this. It earns respect, and it attracts thieves.

Opulent Threads
In play. Silk, gold thread, fur and even gems. People with a Luxurious lifestyle are laughed at without it.

Greatcoat or cloak
In play. It keeps out cold and rain, so rolls to survive those are 1 step easier.
Hiding things. What is easy to hide becomes half again as easy under it, and what is hard to hide only half as hard. Something in between gets 1 step. {177}

Longcoat
In play. Hiding something is a matter of covering its outline, and a long coat hangs loosely over it. What is easy to hide becomes half again as easy, and what is hard to hide only half as hard. A pocket pistol goes from +4 to +6. {177}

Oilskins
In play. Oiled cloth sheds water, so rolls to survive rain and spray are 2 steps easier. Sailors wear them.

Arctic Outfit
In play. Heavy fur, so rolls to survive great cold are 2 steps easier. On a mild day it is far too hot.

Desert Outfit
In play. Loose, light robes let air in and keep the sun off, so rolls to survive great heat are 1 step easier. In cold rain it does no good at all.

Racing Horse
In play. Bred to win: 1 step more Quickness and Dexterity than an ordinary horse, so Quickness d10 and Dexterity d8. It is an ordinary horse in everything else, and that includes being afraid of gunfire.

War Horse
In play. Large and trained for a charge: 1 step more Toughness and Willpower than an ordinary horse. It never panics in a fight unless it is badly wounded, and it knows how to kick and bite.

Pony
In play. A small horse for small riders: goblins, gnomes, sprites and dwarves. Being smaller, it has 1 step less Strength and Toughness.

Dromedary Camel
In play. Its short coat and its hump make it a desert animal: 2 steps easier for it to survive great heat, and weeks without water. It is slower than a horse, smells, and spits.

Bactrian Camel
In play. Its thick coat makes it an animal for cold deserts: 2 steps easier for it to survive great cold, and weeks without water. It is slower than a horse, smells, and spits.

Forest Elephant
In play. Quicker than the large kind by 1 step, and angrier. It has 2 steps less Strength and Toughness, so it carries only a driver and one person in a howdah.

Bush Elephant
In play. Strength and Toughness of 2d12 and 30 health. It carries a driver and four people, or pulls four times what a horse can. It can run, but not sprint. Its tusks do d12.

Mammoth
In play. An elephant for the snow: 1 step more Strength and Toughness, and 3 steps easier for it to survive great cold.

Work Horse
In play. The horse all others are measured by. Strength d12+d4, Quickness d8, 12 m of movement and 20 health. It will do for riding, for a cart and for a plow.

Draft Horse
In play. Bred to pull: 1 step more Strength and Toughness than an ordinary horse, and 1 step less Quickness, because all that muscle is heavy.

Mule
In play. The size of a pony, and better at carrying than at being ridden. It has 1 step less Quickness, and 2 steps more Willpower, which means that it does what it wants.

Oxen
In play. For heavy loads that can take their time. Oxen pull half again as much as horses. They live on grass, so they need less feed on a journey.

Yak
In play. An ox for high mountains: 2 steps easier for it to survive the cold and the thin air. It can also be trained for riding.

Saddle
In play. It has a seat and stirrups to hold on with. Without one, everything that needs [Ride] is 3 steps harder.

Bit and Bridle
In play. The rider can steer through the reins: {+1 Ride}, or {+1 Handle Animal} from the ground.

Riding Crop
In play. A tap tells the animal to hurry or to jump: {+1 Ride} for that. It doesn’t add to the step from a bit and bridle.

Harness
In play. It puts the load on the animal’s shoulders, so that it can pull with its full strength. Every animal in front of a cart or a carriage needs one.

Pack Saddle
In play. Two large packs that balance each other. A horse carries 100 kg this way and an ox 150 kg, but nobody can ride on it.

Saddlebags
In play. They hang behind the saddle, so the rider still has room. 20 kg in all.

Saddle Holsters
In play. A pistol or a carbine is at hand without being worn. The two in front of the saddle fit only pistols, and anything longer goes behind.

Howdah, 1 person
In play. A comfortable chair with a roof against sun and rain, and curtains against curious eyes. It fits a camel or an elephant.

Howdah, 4 person
In play. A small covered cabin. Only a large elephant can carry it, with the driver in front.

Cab
In play. Light and quick, for a driver and three passengers in town. One horse can pull it. A second either doubles the load or makes it faster.
Needs. One or two horses, bought separately.

Carriage
In play. Springs and a closed cabin make it a comfortable way to travel, and it shows that the family has money. Four sit inside, six if they squeeze, and two more ride outside.
Needs. Two or four horses, bought separately. Four pull twice the load or go faster.

Stagecoach
In play. For many people over long distances: nine to twelve inside, more on the roof, and room for a driver and two guards. It is hard to turn.
Needs. Four to eight horses, bought separately. Two can manage half a load.

Cart
In play. One axle makes it easy to turn. One or two people sit in front, and small loads go behind: 600 kg with one horse.
Needs. One or two horses, or one ox, bought separately.

Wagon
In play. Four wheels carry 1,000 kg with two horses, but it is slow and hard to turn. With a canvas roof it is a home on the road.
Needs. Two or more horses, oxen or mules, bought separately.

Tachanka
In play. A war wagon. One person drives while two fire a heavy weapon from the back, such as a Swivel Gun.
Needs. Two or more horses and the weapon, bought separately.

Clockwork Curricle
In play. A toy for the rich. Clockwork and steam drive its light frame at 10 m, and only a galloping horse is faster. There is room for two and a picnic.
Upkeep. Someone has to feed the fire, or it runs out of steam after half an hour.

Iron Horse
In play. Like a small railway engine on road wheels. It takes the place of four horses in front of an ordinary wagon or carriage, and it never gets tired.
Needs. A driver and a stoker. There is no room for passengers.

Steam Carriage
In play. Slower than a carriage with four horses, but it can go on day and night as long as there is coal and water. Six sit inside and four outside.
Needs. A driver and a stoker.

Acid Flask
In play. Thrown with [Thrown Weapons], it burns the target for d2 a round for 4 rounds. Anyone within 1 m takes 1 damage. Scrubbing it off takes 6 actions.
As a tool. It eats through about a fistful of nearly anything, such as the bolt of a lock.

Liquid Fire
In play. Thrown with [Thrown Weapons], it burns the target for d6 a round for 6 rounds, and anyone within 1 m for 1 damage a round for 3 rounds. Poured out, it makes a wall of fire.
Why it is feared. It sticks and keeps burning, and water doesn’t put it out.

Liquid Nitrogen
In play. Thrown with [Thrown Weapons], it freezes the target for d6 a round for 4 rounds.
As a tool. Metal that is this cold turns brittle, so one sharp blow breaks a lock, a bar or a chain.

Bottled Lightning
In play. Opened, it fires one bolt for d12, aimed with [Pistols] at 2 steps harder. The shock makes the target lose an action. Thrown, it uses [Thrown Weapons] and also shocks everyone within 1 m for d4.
The catch. The thunder can stun everyone within 2 m, and that includes whoever opened it.

Smoke Pellet
In play. Two chemicals mix when the clay breaks and fill 3 m with thick, harmless smoke. It lasts one round: long enough to slip away.

Thermite
In play. It burns hot enough to melt metal, for 30 damage to whatever it is spread on, such as a safe or a hinge.
Not a weapon. It has to be put in place and lit, so it can’t be thrown.

Alchemical Glue
In play. Two parts, mixed when needed. It sets in 3 rounds, where ordinary glue takes a minute, and steam doesn’t loosen it. Only Universal Solvent does.

Universal Solvent
In play. It dissolves ordinary glue at once, and alchemical glue ten times more slowly. It opens letters, frees people and ruins furniture.

Balloon
In play. The gas inside is lighter than air, so it lifts a note over a wall or a candle into the sky as a signal. It carries no more than that.

Dragon Fountain Firework
In play. A tube that sprays sparks for a minute. Held like a club, it does d6 fire damage, with the skill [Clubs] at 1 step harder. It sets fire to paper, dry cloth and tinder.
Once only. When it goes out, it can’t be lit again.

Screaming Pinwheel Firework
In play. It spins and shrieks for 4 rounds. Within 1 m the sparks burn for d2, and within 3 m nobody hears anything else. Good for covering a noise.

Star Candle Firework
In play. It fires a bright star every round, six in all. Each lights up the dark like a torch, and blinds whoever stands where it lands. Aimed with [Pistols] at 2 steps harder, because it is only a cardboard tube.

Automated Lockpick, per rating
In play. The machine does the skilled part, so its rating takes the place of [Mechanics]: d2 at rating 1, d6 at 3, d10 at 5. That is useful only for someone who isn’t already better.
The price. 600 sc for each rating, so rating 3 costs 1,800 sc.

Gas Mask
In play. A filter cleans the air, so poison gas and dust do nothing to you. It has to be changed after 24 hours, and a new one costs 100 sc.

Atmospheric Apparatus
In play. It brings its own air, so it works where a gas mask can’t: under water, or where there is no air at all. The tank lasts 30 minutes.
Weight. 24 kg.

Grapple Gun
In play. Gas shoots the hook up to 100 m straight up, much farther than an arm can throw. Clockwork then helps pull you up, so the climb is 2 steps easier: {+2 Athletics}.

Spearhook
In play. The barbs hold on to whatever it hits, and the gears pull the line in. It drags a light thing to you, or you to a heavy thing such as a wall.
As a weapon. It does d8 with the skill [Projectile Weapons]. Then both wrestle, with the target 2 steps worse off, and the loser is pulled to the winner.
Upkeep. Every shot ruins the head. A new one costs 50 sc.

Clawhook
In play. It does what a Spearhook does, but magic opens and closes the claw. You can let go whenever you want, such as halfway across a ravine, and nothing needs replacing.

Web Launcher
In play. It spins thread like a spider, sticky or smooth. A sticky end and a smooth line make a climbing rope.
As a weapon. Aimed with [Projectile Weapons], it does no damage but can stick someone to the spot. Beyond 20 m it is harder to hit.

Hydraulic Gauntlets
In play. Pistons strengthen the fists: a punch with [Unarmed] does d6. Wrestling, climbing and crushing things are 2 steps easier.
The catch. They are large and clumsy, so fine work such as picking a lock is 1 step harder.

Spring-Heeled Jacks
In play. Every step bounces. You move half again as fast, so {MOVE} m becomes {MOVE*} m for you, and jumping is 2 steps easier: {+2 Acrobatics}.
The catch. You stand on a small tip, so keeping your balance is 1 step harder. You are also 30 cm taller, and not easy to overlook.

Spark Bag
In play. Magic in the lining lights a grenade as it comes out. That saves an action, so a grenade takes 2 instead of 3. {91, 154}

Wing Cloak
In play. Jumping from a height and holding the hem makes it stiff, and it glides like a wing. That takes the skill [Pilot]. Until then it is an ordinary cloak.

Flying Broomstick
In play. The fastest way to fly: 20, 40 or 80 m at its three speeds. It can hover and turn on the spot. It answers to the skill [Pilot], and carries one rider.

Flying Carpet
In play. Slower than a broom, at 15, 30 or 60 m, but it is 2 m by 2 m and carries 800 kg. It can hover. Someone steers it with the skill [Pilot].

Potion, per force
In play. The spell was cast when the potion was brewed, so drinking it always works: no roll and no drain. It works only on the person who drinks it, which is why most are for healing or strengthening.
The price. 100 sc for each point of force. A potion that heals at force 1 costs 100 sc, and at force 6 it costs 600 sc.

Scroll, per force
In play. The spell is written out, so a caster who can read the language doesn’t have to know it. It can be read again and again. Drawing it and reading it take 1 action each, and drain is as usual.
The price. 200 sc for each point of force, up to force 6. At force 3 that is 600 sc.
Hiding it. A rolled sheet slips up a sleeve: {+1 Stealth}. {139}

Spell tile, per force
In play. The spell waits inside the clay. Smashing the tile lets it out, without drain. A caster uses their own skill for it, and a Mundane rolls only the attribute die. For a Null it always fails.
The price. 200 sc for each point of force. At force 3 that is 600 sc.
Hiding it. It is a small, flat tile: {+3 Stealth}. {139}

Wand, per force and charge
In play. The power comes from the wand instead of the caster, so there is no drain and no harm if the spell fails. It holds one spell.
Charging it. Taking 2 drain puts 1 point of force back, so a caster can fill it on a quiet day.
The price. 200 sc times force times charges. Force 2 with 10 charges costs 4,000 sc.

Staff, per force and charge
In play. The caster puts spells in while there is time to rest, and lets them out later without drain. It is a way to start a fight with more magic than they could cast in one day.
Limits. No spell above the staff’s force, and all of them together no more than its charges.
The price. 500 sc times force times charges. Force 2 with 10 charges costs 10,000 sc.

Spellbook, per force rating
In play. It holds spells that aren’t in the caster’s head. With 1 hour of quiet study for each point of force, they trade a spell they know for one in the book, so they can prepare for tomorrow.
The price. 100 sc for each point of force it holds. The usual book holds 100 points and costs 10,000 sc.

Expendable focus, per rating
In play. It gathers the caster’s power for a single spell: 1 step on the casting skill for each rating, up to 3. Then it is used up.
The price. 200 sc for each rating, so rating 3 costs 600 sc.

Spell focus, per rating
In play. It is tuned to one spell and lasts forever: 1 step on the casting skill for each rating, up to 3, whenever you cast that spell.
The price. 10,000 sc for each rating.

School focus, per rating
In play. It helps with every spell of one school and lasts forever: 1 step on the casting skill for each rating, up to 3. That is why it costs five times as much as a focus for one spell.
The price. 50,000 sc for each rating.
`.trim().split('\n\n').map(x => { const [n, ...l] = x.split('\n'); return [n, l]; }));
const GROUPWORDS = {
  "Kits and tools": "A tool makes a job possible or easier. How well it goes still depends on the skill, and for most of these that is [Mechanics].",
  "Camp and travel": "On the road, weather, heights and long distances can harm people as surely as a sword. Good gear takes some of that danger away, and [Wilderness] is the skill for living outdoors.",
  "Bags and holders": "What matters is how much it holds and how quickly they can reach it in a fight.",
  "Light and fire": "In the dark, everything that needs eyes is harder: 1 step in dim light, 2 in deep shadow and 3 when it is nearly black. A light takes steps of that away. {73}",
  "Writing and seals": "In a world of letters, a seal is as good as a signature. Faking one takes [Deceit].",
  "Seeing and measuring": "These help the senses, so they help only someone who is already paying attention.",
  "Tricks and trouble": "Little of this is honest. What you have in your pockets says a lot about how you live.",
  "For weapons": "In a fight, every action counts. These save an action, or keep a weapon close or out of sight.",
  "Everyday": "People judge by clothes. Whoever is better dressed has an easier time in a conversation, by about 1 step for each level between them, and the GM has the last word. {178}",
  "Weather and hiding": "Clothes for one kind of weather do no good in another, and can even make it worse. {177}",
  "Riding animals": "Riding takes the skill [Ride]. Feed, a saddle and a bridle come on top of the price.",
  "Working animals": "These pull and carry. Leading them takes [Handle Animal], and driving a cart or a wagon takes [Drive].",
  "Riding gear": "Gear is made for one kind of animal. A bridle for a camel doesn’t fit a horse. {186}",
  "Vehicles": "Driving takes the skill [Drive]. How fast it goes depends on the animals or the engine in front.",
  "Alchemy": "Alchemists use magic to make these, but what comes out isn’t magical. That is why they work for everyone, even for a Null. {151}",
  "Machines": "Magic went into making the parts, so they are far ahead of their time and cost accordingly. {151}",
  "Flying": "Flying takes the skill [Pilot]. A fall is the risk, so it shouldn’t be your weakest skill.",
  "For casters": "These save drain, add spells or make casting surer, so they are worth most to someone who casts. Only one focus can be used on a spell, and it takes an extra action. {154}"
};
if (typeof module !== 'undefined') module.exports = {REACT, ARMS, ARMORWORDS, ARMORALL, GOODS, MORE, GROUPWORDS};
