import assert from 'node:assert/strict';
import test from 'node:test';
import { tallyBoithokVotes } from '@apa-ashche/shared';

test('tallyBoithokVotes detains sole majority target', () => {
  const votes = new Map([
    ['p1', 'p3'],
    ['p2', 'p3'],
    ['p3', 'skip'],
  ]);
  const res = tallyBoithokVotes(votes, ['p1', 'p2', 'p3', 'p4']);
  assert.equal(res.outcome, 'detained');
  assert.equal(res.targetSessionId, 'p3');
  assert.deepEqual(res.tally.p3, ['p1', 'p2']);
  assert.deepEqual(res.tally.skip, ['p3']);
});

test('tallyBoithokVotes returns skipped when skip wins', () => {
  const votes = new Map([
    ['p1', 'skip'],
    ['p2', 'skip'],
    ['p3', 'p1'],
  ]);
  const res = tallyBoithokVotes(votes, ['p1', 'p2', 'p3']);
  assert.equal(res.outcome, 'skipped');
  assert.equal(res.targetSessionId, undefined);
});

test('tallyBoithokVotes returns tie between two players', () => {
  const votes = new Map([
    ['p1', 'p2'],
    ['p2', 'p1'],
  ]);
  const res = tallyBoithokVotes(votes, ['p1', 'p2', 'p3']);
  assert.equal(res.outcome, 'tie');
  assert.equal(res.targetSessionId, undefined);
});

test('tallyBoithokVotes returns tie between player and skip', () => {
  const votes = new Map([
    ['p1', 'p2'],
    ['p2', 'skip'],
  ]);
  const res = tallyBoithokVotes(votes, ['p1', 'p2']);
  assert.equal(res.outcome, 'tie');
  assert.equal(res.targetSessionId, undefined);
});

test('tallyBoithokVotes returns skipped when zero votes are cast', () => {
  const res = tallyBoithokVotes(new Map(), ['p1', 'p2', 'p3']);
  assert.equal(res.outcome, 'skipped');
  assert.deepEqual(res.tally, {});
});

test('tallyBoithokVotes ignores votes from detained players or targeting detained players', () => {
  const votes = new Map([
    ['ghost1', 'p2'],
    ['p1', 'ghost1'],
    ['p2', 'skip'],
  ]);
  const res = tallyBoithokVotes(votes, ['p1', 'p2']);
  assert.equal(res.outcome, 'skipped');
  assert.deepEqual(res.tally, { skip: ['p2'] });
});
