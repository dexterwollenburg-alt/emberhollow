'use strict';
// Emberhollow - lesson hand-ins. A lesson that has you make something is not done the moment you make it: you take
// what you made back to the teacher, who takes it off you (nothing made on the island leaves it anyway), looks it over
// and says well done, and that finishes the lesson. Gathering lessons (ore, logs, fish...) still finish on the spot,
// since what you gather feeds the next lesson.

// skill -> what the teacher wants to see: an item id, or a test on item ids
const HANDIN = {
  fletching: 'arrow_shaft', smithing: 'bronze_bar', woodworking: 'wooden_shield',
  cooking: id => RECIPES.some(r => r.skill === 'cooking' && r.out[0] === id),
  leatherworking: id => RECIPES.some(r => r.skill === 'leatherworking' && r.out[0] === id),
  herblore: 'mend_draught', runecraft: 'gale_rune', brewing: 'barley_ale', glassblowing: 'glass_bead', masonry: 'stone_brick',
  weaving: 'wool_cloth', gemcutting: 'opal', tinkering: 'cog', scribing: 'field_notes', candlemaking: 'tallow_candle', astronomy: 'sky_sketch',
};
const handinFits = (sk, id) => typeof HANDIN[sk] === 'function' ? HANDIN[sk](id) : HANDIN[sk] === id;
// the thing in your pack that will do (the first one found)
const handinItem = sk => { const s = P.inv.find(s => s && handinFits(sk, s.id)); return s ? s.id : null; };
const teacherOf = sk => { const l = LESSONS.find(l => l[0] === sk); return l && l[1]; };
const itemNm = id => ITEMS[id].name.toLowerCase();

for (const sk in HANDIN) {
  // making it no longer ends the lesson by itself
  LESSON_GATE[sk] = () => false;
  // and the Quests tab says to bring it back
  const l = LESSONS.find(l => l[0] === sk); if (l && NPCS[l[1]]) l[3] += ` Then take what you made to ${NPCS[l[1]].name}.`;
}

// making the thing during the lesson: remember it, and say where to take it
{
  const xp0 = addXp;
  addXp = function (skill, amt) {
    const r = xp0(skill, amt);
    if (HANDIN[skill] && P.lessons[skill] === 1 && !P.flags['made_' + skill]) {
      const id = handinItem(skill), who = teacherOf(skill);
      if (id && who) { P.flags['made_' + skill] = 1; setTimeout(() => questMsg(`Now take the ${itemNm(id)} back to ${NPCS[who].name} to finish the lesson.`), 0); } // (after the line saying you made it)
    }
    return r;
  };
}

// handing it in: the teacher takes one, says a word about it, and the lesson is done
function handIn(sk, who) {
  const id = handinItem(sk); if (!id) return false;
  const N = NPCS[who].name, nm = itemNm(id);
  removeItem(id, 1); UI.dirty = true;
  msg(`You hand ${N} ${ITEMS[id].one || aOne(nm)}.`, 'quest');
  UI.talk(N, [sk === 'cooking' && P.flags.pimBurnt ? 'Let me see... Pink all through, and not a spot of black on it. Much better!' : `Let me see ${/s$/.test(nm) ? 'those' : 'that'} ${nm}... Yes, that is good work for a first try.`, `I will keep ${/s$/.test(nm) ? 'these' : 'this one'}. Nothing you make here leaves the island with you anyway.`, 'Well done. You have the knack of it now.'], () => lessonDone(sk));
  return true;
}
// a teacher waiting on something you made checks for it whenever you talk to them or ask to learn
function handinReady(who) {
  for (const [sk, w] of LESSONS) if (w === who && HANDIN[sk] && P.lessons[sk] === 1 && P.flags['made_' + sk] && handinItem(sk)) return sk;
  return null;
}
// the cooking lesson's first shrimp always burns (js/game.js): Pim takes a look, laughs it off and hands you another,
// and that one comes out right (nothing burns in the lesson after the first)
function pimBurnt() {
  if (P.lessons.cooking !== 1 || !P.flags.burnt1 || P.flags.pimBurnt) return false;
  const N = NPCS.cook.name; P.flags.pimBurnt = 1;
  if (invCount('burnt_food')) removeItem('burnt_food', 1); UI.dirty = true;
  UI.talk(N, ['Let me see... Ha! Burnt black. Do not look so glum, everyone burns their first one. I did.', 'Watch the pan, not the door, and take it off as soon as it turns pink.', 'Here, have another go. Cook this one on my range and bring it to me.'],
    () => { giveItem('raw_shrimp', 1); msg(`${N} gives you a raw shrimp.`, 'quest'); questMsg(`Cooking lesson: cook the new shrimp and take it to ${N}.`); });
  return true;
}
for (const who of new Set(Object.keys(HANDIN).map(teacherOf).filter(Boolean))) {
  const d = NPCS[who]; if (!d) continue;
  for (const op of ['Talk-to', 'Learn']) {
    const i = d.opts.indexOf(op); if (i < 0) continue;
    const f = d.act[i];
    d.act[i] = function (...a) { const sk = handinReady(who); if (sk && handIn(sk, who)) return; if (who === 'cook' && pimBurnt()) return; return f.apply(this, a); };
  }
}
// made it, then lost or used it before handing it in: the teacher says to make another
{
  const teach0 = teach;
  teach = function (type) {
    for (const [sk, w] of LESSONS) if (w === type && HANDIN[sk] && P.lessons[sk] === 1 && P.flags['made_' + sk] && !handinItem(sk)) {
      const want = typeof HANDIN[sk] === 'string' ? 'another ' + itemNm(HANDIN[sk]) : 'another one';
      msg(`${NPCS[type].name}: You made one, but you do not have it with you now. Make ${want} and bring it to me.`, 'quest');
    }
    return teach0(type);
  };
}

// ---------- who wants a word with you: the mark over a person's head ----------
// '?' someone you have not talked to yet about something new (a lesson or a quest to start), '!' someone you can go
// back to and finish part of what you are doing (a lesson or a quest step that ends with them). Read by the renderer for the marks over heads.
function talkMark(type) {
  if (!P || !P.lessons) return null;
  let mark = null;
  for (const [sk, who] of LESSONS) if (who === type) {
    if (!P.lessons[sk]) mark = mark || '?';
    else if (P.lessons[sk] === 1 && HANDIN[sk] && P.flags['made_' + sk] && handinItem(sk)) return '!';
  }
  if (type === 'cook' && P.lessons.cooking === 1 && P.flags.burnt1 && !P.flags.pimBurnt) return '!';
  const fs = P.quests.first || 0;
  if (type === 'elder') { if (!fs) return '?'; if (fs === 7) return '!'; }
  if (fs >= 8) for (const q of QUESTS) if (q.linked && q.linked.giver === type) {
    const s = P.quests[q.id] || 0, n = q.linked.steps.length;
    if (s === n + 1) return '!'; if (!s) mark = mark || '?';
  }
  if (type === 'harbourmaster') { const g = P.quests.grad || 0; if (g === 2) return '!'; if (!g && islandTasks().every(t => t[1])) mark = mark || '?'; }
  return mark;
}
