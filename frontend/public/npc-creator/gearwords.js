// What the goods of chapters 8 and 9 do in play, and why. Wording is our own; the marks are explained in gear.js.
// An item, then its lines. Each line starts with a short label. Items without {page} use the page in gear.js.
const MORE = Object.fromEntries(`
Adventurer's Kit
In play. It stands for all the small things a traveler would pack. When one of them is needed, the GM decides if it is inside, so nobody has to write down every candle.

Lockpick
In play. Picking a lock is a roll with [Mechanics]. Without proper picks, a hatpin or a bit of wire will do, but that is 2 steps harder, because it bends and slips.

Crowbar
In play. It adds leverage, so prying open a crate or a door is 1 step easier.
As a weapon. It works as a d4 club. It wasn't made for that, so it is 2 steps harder to use than a real one. {91}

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
In play. Smaller than a farmer's shovel, so a soldier can carry it all day. It digs trenches, graves and treasure.

Mining Pickaxe
In play. Nobody can mine rock without one.
As a weapon. It does d6, but it wasn't made for fighting, so it is 2 steps harder to use. The Pickaxe under Weapons was. {91, 147}
Hiding it. Conceal −3. It is long and heavy, so their Stealth die counts as 3 steps lower when someone looks for it. {139}

Block and Tackle
In play. Pulleys spread a weight over more rope, so whoever pulls has 2 steps more Strength. @ has Strength {STR}, which would count as {STR+2}.
Setting it up. It takes a roll with [Mechanics], and rope, which is bought separately.

Wire Cutters
In play. They snip wire without the noise of breaking it, which matters when the wire is part of an alarm or a trap.

Wire
In play. A knife or brute force won't break it, but wire cutters will. It carries heat and electricity, so it is useful for traps and machines. The price is for 1 m.

Glue
In play. Heat it, spread it, and press the parts together for a minute. Steam loosens it again, because it dissolves in water. That is also how a sealed envelope can be opened.

Sewing Needle
In play. For mending clothes, or for sewing a hidden pocket into a coat.

Bedroll
In play. It holds in warmth while they sleep, so rolls to survive the weather are 1 step easier.
Packing. Gear can be rolled up inside it, and a knapsack or saddlebag then holds 5 kg more.

Blanket
In play. Wool holds in warmth, so rolls to survive the cold are 1 step easier. Together with a bedroll that makes 3 steps, because the blanket then counts double.

Tent
In play. It keeps off the worst of the weather for two people. Four goblins, gnomes or sprites fit, or a single minotaur or sasquatch with their feet pulled in.

Cot
In play. It keeps them 20 cm off the ground, away from water and crawling things. At 15 kg it is something for a camp, not for a backpack.

Hammock
In play. It needs two trees or posts, and nothing on the ground can crawl in. Sailors use them because they take up no room and swing with the ship.

Canvas Tarp
In play. 4 square meters of heavy cloth. Water runs off it for a while, and oil or wax makes that last longer.

Canteen
In play. It holds a day's sips, not a day's water, so on a long march through dry country more than one is wise.

Pot
In play. For cooking over a fire. A meal for one or two people.

Cauldron
In play. Cast iron, treated so that chemicals don't eat it. That makes it as good for brewing as for soup. It holds 4 to 5 liters.

Rope, hemp, 10m
In play. The cheap kind. It is heavy at 10 kg, and 2 points of damage cut it through.

Rope, silk, 10m
In play. It weighs 2 kg instead of 10 and takes 5 points of damage before it breaks. Silk threads are thin and very strong.

Rope, aetherite, 10m
In play. It takes 10 points of damage before it breaks. Magic runs along it the way electricity runs along a wire, so a mage may think of clever uses. The GM decides what works.

Grappling Hook
In play. A hook with several points on a rope. They throw it with the skill [Thrown Weapons], and it flies about as many meters as their Strength: {STRM} m for @, and farther with a harder roll.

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
In play. The silk catches the air, so they come down at 6 m per second instead of falling freely. If the landing goes wrong, it costs only 3 damage.
Weight. 14 kg of silk in a backpack. Nobody carries it by accident.

Air Bladder
In play. They breathe out, then take one more lungful from the bag, so they last twice as long under water or in a room full of gas.

Barometer
In play. The weight of the air changes before the weather does, and it drops the higher they go. Rolls to guess the weather or the height are 1 step easier.

Compass
In play. The needle always points north, so it is harder to get lost: {+1 Navigation}. Strong magnets confuse it, which also makes it good for finding them.

Sextant
In play. It measures the height of the sun or a star to work out how far north or south they are: {+2 Navigation}.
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
The shutter. Closing it hides the light in an instant without putting out the flame, so it is ready again when they need it.
Upkeep. Lighting it takes 2 or 3 actions, and it burns 100 ml of oil an hour. {145, 146}

Torch
In play. Cheap, bright and quick: one action to light. It takes away 3 steps of darkness within 2 m, 2 steps within 5 m and 1 step within 10 m. It is gone after an hour.
The catch. Putting it out takes 3 actions, or 1 with water, and everybody sees it coming.

Candle
In play. A weak light: it takes away 2 steps of darkness right where it stands and 1 step within 3 m. Wind and rain put it out, and others can see it from much farther away than it shines.

Candle Lantern
In play. It gives no more light than the candle inside. What it adds is a roof and glass, so the wind doesn't blow the candle out.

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
For grip. Rubbed on the hands it soaks up sweat, so holding on to something is 1 step easier. It leaves white handprints on everything they touch.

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
In play. Polished steel, so it doesn't break. They can look around a corner without putting their head there.

Ear Trumpet
In play. The cone gathers sound: {+1 Perception} for hearing whatever they point it at. The wide end against a door or a wall lets them listen to the other side.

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
In play. A key with most of it filed away, so it slips past the parts of a lock that stop a wrong key. They roll d2 and Intelligence, whatever their skill.
If it fails. Nothing is lost. It doesn't set off a trap in the lock, and they can still pick it.

Caltrops
In play. Four iron points, so one always sticks up. Whoever steps on them takes d4 damage to the foot, and a hurt leg is 2 steps worse until it is healed. A bag covers 4 square meters. {87, 143}

Marbles
In play. Spread out, they cover 5 square meters. Anyone who steps there needs a roll of 12 or more with Acrobatics and Dexterity, or they fall.
Other uses. One marble shows if a floor slopes or how deep a hole is, and draws a guard around a corner.

Flypaper
In play. It catches flies. Stuck to a window before it is broken, it holds the pieces, so nothing falls and makes a noise.

Powder Dust
In play. In the air it shows drafts, and the outline of someone invisible. On the floor it shows who walked there.
In the eyes. Blown into someone's face, it blinds them for a moment unless they react in time.

Manacles
In play. On the wrists, anything that needs the arms is 2 steps harder, such as aiming or swinging a sword. On the ankles, moving is 2 steps harder.

Earplugs
In play. Loud noise can't deafen them as easily: that is 1 step easier to resist. Quiet sounds are lost as well: {-1 Perception} for hearing. A thunder bomb is a good reason to wear them.

Perfume
In play. The right scent leaves a good impression: {+1 Interaction}. The wrong one for the company makes it 1 step harder instead.

Brass Knuckles
In play. A bare fist does d4 that only stuns. With these, half of that is a real wound. Someone who is already a hard hitter does d6. {94}
Skill. They punch with [Unarmed].

Folding Knife
In play. A small dagger that does d4 damage, with the skill [Blades].
Hiding it. The blade folds into the handle, so it is half as long and looks harmless: {+2 Stealth}. If they are patted down, it is only half of that. {139, 145}

Concealed Sheath
In play. Strapped to a wrist, an ankle or the waist, where people don't look: {+1 Stealth} for hiding what is in it. This adds to the weapon's own Conceal.
The catch. It is made for one particular dagger or small pistol, and it can't be a quick draw holster as well.

Quick Draw Holster
In play. Drawing a weapon takes an action. From this holster it is free, so they can draw and attack at once.
Fast enough? It needs Quickness d8 for a small weapon and d10 for a one-handed one. @ has Quickness {QUI}. It is made for one particular weapon.

Weapon Cord
In play. It ties the weapon to the wrist. If someone knocks it out of their hand, they have it back with one action and don't have to bend down for it.

Bandolier
In play. A wide belt across the chest, so everything is within reach. It holds 8 things the size of a pistol, or 60 paper cartridges, and one large item on the hip.
A second one. It gets in the way of the first, so it holds only 4 such things or 40 cartridges.

Cartridge Box, Waist, 18
In play. Paper cartridges stand in drilled holes, dry and ready. They can wear one of these and two shoulder boxes.

Cartridge Box, Shoulder, 26
In play. Paper cartridges stand in drilled holes, dry and ready. They can wear two shoulder boxes and one on the waist.

Cartridge Box, Shoulder, 36
In play. Paper cartridges stand in drilled holes, dry and ready. They can wear two shoulder boxes and one on the waist.

Cartridge Wallet
In play. It keeps loaded breech cartridges in order, so that reloading a modern gun goes quickly.

Breech cartridge
In play. An iron cartridge with powder and shot already inside, for guns that open at the back. Having spares loaded beforehand saves time in a fight, and they can be filled again.

Powder Horn
In play. It holds powder for 20 shots, and horn makes no sparks.
As a bomb. Lit with a fuse and thrown, it explodes like an Explosive Grenade, but for d8.

Quiver
In play. It keeps arrows dry and close. They can carry three: one on the back and one on each hip.

Telescopic Scope, per rating
In play. It brings the target closer to the eye. Shooting far is harder by 2, 4 or 6 steps, and every rating takes away 1 of those. They have to spend an action on taking aim first. {92, 167}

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
In play. For heavy loads that can take their time: they pull half again as much as horses. They live on grass, so they need less feed on a journey.

Yak
In play. An ox for high mountains: 2 steps easier for it to survive the cold and the thin air. It can also be trained for riding.

Saddle
In play. It has a seat and stirrups to hold on with. Without one, everything that needs [Ride] is 3 steps harder.

Bit and Bridle
In play. The rider can steer through the reins: {+1 Ride}, or {+1 Handle Animal} from the ground.

Riding Crop
In play. A tap tells the animal to hurry or to jump: {+1 Ride} for that. It doesn't add to the step from a bit and bridle.

Harness
In play. It puts the load on the animal's shoulders, so that it can pull with its full strength. Every animal in front of a cart or a carriage needs one.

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
Why it is feared. It sticks and keeps burning, and water doesn't put it out.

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
Not a weapon. It has to be put in place and lit, so it can't be thrown.

Alchemical Glue
In play. Two parts, mixed when needed. It sets in 3 rounds, where ordinary glue takes a minute, and steam doesn't loosen it. Only Universal Solvent does.

Universal Solvent
In play. It dissolves ordinary glue at once, and alchemical glue ten times more slowly. It opens letters, frees people and ruins furniture.

Balloon
In play. The gas inside is lighter than air, so it lifts a note over a wall or a candle into the sky as a signal. It carries no more than that.

Dragon Fountain Firework
In play. A tube that sprays sparks for a minute. Held like a club, it does d6 fire damage, with the skill [Clubs] at 1 step harder. It sets fire to paper, dry cloth and tinder.
Once only. When it goes out, it can't be lit again.

Screaming Pinwheel Firework
In play. It spins and shrieks for 4 rounds. Within 1 m the sparks burn for d2, and within 3 m nobody hears anything else. Good for covering a noise.

Star Candle Firework
In play. It fires a bright star every round, six in all. Each lights up the dark like a torch, and blinds whoever stands where it lands. Aimed with [Pistols] at 2 steps harder, because it is only a cardboard tube.

Automated Lockpick, per rating
In play. The machine does the skilled part, so its rating takes the place of [Mechanics]: d2 at rating 1, d6 at 3, d10 at 5. That is useful only for someone who isn't already better.
The price. 600 sc for each rating, so rating 3 costs 1,800 sc.

Gas Mask
In play. A filter cleans the air, so poison gas and dust do nothing to them. It has to be changed after 24 hours, and a new one costs 100 sc.

Atmospheric Apparatus
In play. It brings its own air, so it works where a gas mask can't: under water, or where there is no air at all. The tank lasts 30 minutes.
Weight. 24 kg.

Grapple Gun
In play. Gas shoots the hook up to 100 m straight up, much farther than an arm can throw. Clockwork then helps pull them up, so the climb is 2 steps easier: {+2 Athletics}.

Spearhook
In play. The barbs hold on to whatever it hits, and the gears pull the line in. It drags a light thing to them, or them to a heavy thing such as a wall.
As a weapon. It does d8 with the skill [Projectile Weapons]. Then both wrestle, with the target 2 steps worse off, and the loser is pulled to the winner.
Upkeep. Every shot ruins the head. A new one costs 50 sc.

Clawhook
In play. It does what a Spearhook does, but magic opens and closes the claw. They can let go whenever they want, such as halfway across a ravine, and nothing needs replacing.

Web Launcher
In play. It spins thread like a spider, sticky or smooth. A sticky end and a smooth line make a climbing rope.
As a weapon. Aimed with [Projectile Weapons], it does no damage but can stick someone to the spot. Beyond 20 m it is harder to hit.

Hydraulic Gauntlets
In play. Pistons strengthen the fists: a punch with [Unarmed] does d6. Wrestling, climbing and crushing things are 2 steps easier.
The catch. They are large and clumsy, so fine work such as picking a lock is 1 step harder.

Spring-Heeled Jacks
In play. Every step bounces. They move half again as fast, so {MOVE} m becomes {MOVE*} m for @, and jumping is 2 steps easier: {+2 Acrobatics}.
The catch. They stand on a small tip, so keeping their balance is 1 step harder. They are also 30 cm taller, and not easy to overlook.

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
In play. The spell is written out, so a caster who can read the language doesn't have to know it. It can be read again and again. Drawing it and reading it take 1 action each, and drain is as usual.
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
Limits. No spell above the staff's force, and all of them together no more than its charges.
The price. 500 sc times force times charges. Force 2 with 10 charges costs 10,000 sc.

Spellbook, per force rating
In play. It holds spells that aren't in the caster's head. With 1 hour of quiet study for each point of force, they trade a spell they know for one in the book, so they can prepare for tomorrow.
The price. 100 sc for each point of force it holds. The usual book holds 100 points and costs 10,000 sc.

Expendable focus, per rating
In play. It gathers the caster's power for a single spell: 1 step on the casting skill for each rating, up to 3. Then it is used up.
The price. 200 sc for each rating, so rating 3 costs 600 sc.

Spell focus, per rating
In play. It is tuned to one spell and lasts forever: 1 step on the casting skill for each rating, up to 3, whenever they cast that spell.
The price. 10,000 sc for each rating.

School focus, per rating
In play. It helps with every spell of one school and lasts forever: 1 step on the casting skill for each rating, up to 3. That is why it costs five times as much as a focus for one spell.
The price. 50,000 sc for each rating.
`.trim().split('\n\n').map(t => { const [n, ...l] = t.split('\n'); return [n, l]; }));
// What holds for a whole group, and why. The last line of every item in it.
const GROUPWORDS = {
  'Kits and tools': 'A tool makes a job possible or easier. How well it goes still depends on the skill, and for most of these that is [Mechanics].',
  'Camp and travel': 'On the road, weather, heights and long distances can harm people as surely as a sword. Good gear takes some of that danger away, and [Wilderness] is the skill for living outdoors.',
  'Bags and holders': 'What matters is how much it holds and how quickly they can reach it in a fight.',
  'Light and fire': 'In the dark, everything that needs eyes is harder: 1 step in dim light, 2 in deep shadow and 3 when it is nearly black. A light takes steps of that away. {73}',
  'Writing and seals': 'In a world of letters, a seal is as good as a signature. Faking one takes [Deceit].',
  'Seeing and measuring': 'These help the senses, so they help only someone who is already paying attention.',
  'Tricks and trouble': 'Little of this is honest. What an NPC has in their pockets says a lot about how they live.',
  'For weapons': 'In a fight, every action counts. These save an action, or keep a weapon close or out of sight.',
  Everyday: 'People judge by clothes. Whoever is better dressed has an easier time in a conversation, by about 1 step for each level between them, and the GM has the last word. {178}',
  'Weather and hiding': 'Clothes for one kind of weather do no good in another, and can even make it worse. {177}',
  'Riding animals': 'Riding takes the skill [Ride]. Feed, a saddle and a bridle come on top of the price.',
  'Working animals': 'These pull and carry. Leading them takes [Handle Animal], and driving a cart or a wagon takes [Drive].',
  'Riding gear': 'Gear is made for one kind of animal. A bridle for a camel doesn’t fit a horse. {186}',
  Vehicles: 'Driving takes the skill [Drive]. How fast it goes depends on the animals or the engine in front.',
  Alchemy: 'Alchemists use magic to make these, but what comes out isn’t magical. That is why they work for everyone, even for a Null. {151}',
  Machines: 'Magic went into making the parts, so they are far ahead of their time and cost accordingly. {151}',
  Flying: 'Flying takes the skill [Pilot]. A fall is the risk, so it shouldn’t be the NPC’s weakest skill.',
  'For casters': 'These save drain, add spells or make casting surer, so they are worth most to someone who casts. Only one focus can be used on a spell, and it takes an extra action. {154}'
};
