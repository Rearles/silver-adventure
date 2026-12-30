/* The rules that one player's characters are made with. The Worker decides the same way for the player's own page. */
const rulesOf = (s, who) => ({...s.everyone, tenths: s.players[who]?.tenths ?? 9, choose: true});
