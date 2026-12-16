import test from 'node:test';
import assert from 'node:assert/strict';
import { plans, sessionFor } from '../scripts/practice-plans.mjs';
import { byId } from '../practice/catalogue.mjs';
import { compatible, generate, levels, restore, total } from '../practice/core.mjs';
import { preferences, counts, recommend, discovery } from '../practice/recommend.mjs';

const curated = plans.map(p => ({plan:sessionFor(p),objective:p.objective}));
const settings = params => preferences(new URLSearchParams(params));

for (const players of [1,2,3,4]) {
  for (const [duration, count] of counts) {
    test(`Default recommendation for ${players} at ${duration} minutes`, () => {
      const input = settings({players,duration});
      const {plan,objective} = recommend(input, curated);
      const preset = plans.find(p => p.players===players && p.duration===duration);
      assert.equal(!!objective, !!preset);
      if (preset) assert.deepEqual(plan,sessionFor(preset));
      assert.equal(total(plan),duration);
      assert.equal(plan.settings.players,players);
      assert.equal(plan.blocks.length,Math.min(count,compatible(input).length));
      assert(byId.get(plan.blocks[0].id).intro);
      assert.deepEqual(restore(JSON.stringify(plan)),plan);
      console.log(players,duration,plan.blocks.map(b=>b.id+' '+b.minutes).join(', '));
    });
  }
}

test('Focus, equipment and level restrictions survive automatic fallback', () => {
  for (const players of [1,2,3,4]) for (const duration of counts.keys()) for (const level of levels) {
    for (const wall of players===1 ? [0,1] : [0]) {
      const base = settings({players,duration,level,wall});
      for (const focus of ['',...discovery(base).skills]) {
        const input = settings({players,duration,level,wall,focus});
        const {plan,objective} = recommend(input,curated);
        assert.equal(!!objective,plans.some(p => players===p.players && duration===p.duration &&
          level==='Intermediate' && (!focus || focus===p.focus)));
        assert.equal(total(plan),duration);
        const pool = compatible(input);
        assert(plan.blocks.every(b => pool.some(a=>a.id===b.id) && b.minutes >= byId.get(b.id).minimum));
        assert.deepEqual(discovery(input).matches,pool.filter(a=>!focus || a.focus.includes(focus)));
        assert.equal(plan.settings.level,level);
        assert.deepEqual(plan.settings.facilities,input.facilities);
        if (input.activityCount>plan.blocks.length) assert.throws(()=>generate(input));
      }
    }
  }
});
