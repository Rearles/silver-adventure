// The spells' texts are shared, and speak of "the caster". Here the caster is you, so these say the same to you.
// Name of the first version, then what changes: the line, what it does, in play.
const SPELLYOU = {
  Charm: ['Makes someone adore you', 'The target feels nothing but affection for you and treats you as a devoted friend. It lasts 1 hour per force.', 'Getting past a guard, or turning a rival’s ally. It fails on someone you are openly trying to kill.'],
  'Charm Animal': ['Makes an animal adore you'], 'Enthrall Spirit': ['Makes a spirit adore you'],
  Puppeteer: [, 'You spend your own actions to move the target, who uses their own skills. They know what is happening, can’t call out, and may try to break free every round.', 'It lasts until they succeed or you let go.'],
  'Complex Order': [, 'The order can be as detailed as you like. Casting takes longer the more force you use.'],
  Fantasy: [, 'Any scene you can imagine: another place, a monster, a loved one. Lasts 1 minute per force.'],
  'Astral Perception': [, 'Shows auras, magic weapons and astral beings for 10 minutes per force. Those beings can touch you too.'],
  Beacon: ['Marks a spot only you can sense', 'You always know its direction and distance, for 1 hour per force.'],
  'Combat Precognition': [,, 'Cast it in the morning, before a dangerous day.'],
  Identify: [, 'You choose what to look for. Lasts 1 minute per force.'],
  'Read Mind': [, 'Both sides roll every turn. When you win, you learn something. When the target has won 3 times, it ends.'],
  'Pierce Disguise': [, 'Win, and you learn what the illusion is and what it hides. Lose, and a Perception roll may still show that something is off.'],
  'Stop Time': [, 'You can move, prepare and cast on yourself or the surroundings, but not touch or harm anyone. Each extra force adds a turn.'],
  'Grappling Force': [, 'You roll Telekinetics and Strength against the target’s grapple roll. Lasts 1 round per force.'],
  'Ghost Hands': ['Uses your hands from a distance', 'Anything in sight can be handled with your own skills, for 1 minute per force.'],
  'Repel Object': ['Makes things fall away from you'],
  'Reverse Gravity': [, 'Up 2 m per force, then back down on your next turn, with falling damage each time.'],
  'Create Undead': [, 'It obeys you. You carry drain equal to the force for as long as it exists.'],
  'Dismiss Undead': [,, 'Frees you from the drain, and leaves a problem behind.'],
  'Drain Undead': ['Takes health from an undead and gives it to you', 'd6 damage to the undead, and you heal the same amount.', 'Your own servants can keep you alive.'],
  Antimagic: [,, 'It stops your own magic too.'],
  Counterspell: [, 'You wait for the spell, guess or read its force, then both roll. If you lose, the target still takes extra drain.'],
  'Dispel Magic': [, 'The threshold is twice the spell’s force. If the one who cast it is there to defend it, you both roll.'],
  'Alter Memory': [,, 'Perfect when there should be no witnesses.'],
  Release: [, 'You and its summoner roll, and the stronger force has the advantage. The being then does as it likes.'],
  'Summon Elemental': [, 'Force is shared between how strong it is and how many tasks it does. It stays 1 hour per force. Your Health is lower by its force until it leaves.', 'It costs Health, but no attention.'],
  'Summon Spirit': [, 'Force is shared between how strong it is and how many tasks it does. It stays 1 hour per force. Each spirit takes 1 of your actions every turn.', 'It costs attention, but no Health. It can fight, carry, research or keep watch.'],
  Command: [, 'An unbound being resists with Willpower. One bound to another caster is defended by them, and they will know that you tried.'],
  'Restore Body': [, 'Gives back 1 step of attribute damage, shared out as you like.'], 'Restore Mind': [, 'Gives back 1 step of attribute damage, shared out as you like.'],
  Proficiency: [, '+1 step to one skill that you choose, up to d6, for the next roll that uses it.'],
  'Energy Resistance': [, 'd4 armor against acid, lightning, fire or ice. You pick which when casting.'],
  'Eldritch Siphon': ['Moves your drain onto another caster', 'd6 drain leaves you and lands on the target.'],
  'Vampiric Conduit': ['Takes health from someone and gives it to you', 'd6 damage to the target, and you heal the same amount.', 'It can keep you standing for a long time.'],
  'Force Armor': [,, 'A good first spell if you expect a fight.']
};
const SPELLPART = {line: 0, does: 1, play: 2};
const spellText = (f, k) => SPELLYOU[f.v[0].n]?.[SPELLPART[k]] ?? f[k];
if (typeof module !== 'undefined') module.exports = {SPELLYOU};
