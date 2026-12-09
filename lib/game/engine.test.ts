import { describe, expect, it } from 'vitest';

import * as E from './engine';
import type { Step } from './types';

const steps: Step[] = [
  { kind: 'question', questionId: 1, blockName: 'Holiday Slashers', prompt: 'Q?', answer: 'A', image: null },
  {
    kind: 'vote',
    voteRoundId: 9,
    name: 'Second feature',
    voteSeconds: 30,
    films: [
      { title: 'Rare Exports', year: '2010', poster: null },
      { title: 'Christmas Evil', year: '1980', poster: null },
    ],
  },
];
const players = [
  { id: 'a', nick: 'KrampusKid' },
  { id: 'b', nick: 'FinalGirl84' },
  { id: 'c', nick: 'SlayRide' },
];

const onQuestion = () => E.openBuzzers(E.goTo(E.initialState(), 0, steps.length));

describe('buzzers', () => {
  it('orders buzzes by server time, not arrival', () => {
    let s = onQuestion();
    s = E.addBuzz(s, { id: 'b', at: 200 });
    s = E.addBuzz(s, { id: 'a', at: 100 });
    expect(s.buzzes.map((b) => b.id)).toEqual(['a', 'b']);
    expect(E.currentBuzzer(s)).toBe('a');
  });

  it('ignores buzzes while closed, duplicates, and hidden players', () => {
    let s = E.goTo(E.initialState(), 0, steps.length);
    s = E.addBuzz(s, { id: 'a', at: 1 });
    expect(s.buzzes).toHaveLength(0);
    s = E.openBuzzers(s);
    s = E.addBuzz(s, { id: 'a', at: 1 });
    s = E.addBuzz(s, { id: 'a', at: 2 });
    s = E.toggleHidden(s, 'c');
    s = E.addBuzz(s, { id: 'c', at: 3 });
    expect(s.buzzes.map((b) => b.id)).toEqual(['a']);
  });

  it('wrong passes to the next buzzer; right settles and locks', () => {
    let s = onQuestion();
    s = E.addBuzz(s, { id: 'a', at: 1 });
    s = E.addBuzz(s, { id: 'b', at: 2 });
    s = E.judge(s, 'wrong');
    expect(E.currentBuzzer(s)).toBe('b');
    expect(s.buzzOpen).toBe(true);
    s = E.judge(s, 'right');
    expect(s.buzzOpen).toBe(false);
    s = E.openBuzzers(s);
    s = E.addBuzz(s, { id: 'c', at: 3 });
    expect(s.buzzes).toHaveLength(2);
  });

  it('keeps the answer off the public state until revealed', () => {
    let s = onQuestion();
    expect(E.toPublic(s, steps, players, 1).question?.answer).toBeNull();
    s = E.reveal(s);
    expect(E.toPublic(s, steps, players, 2).question?.answer).toBe('A');
  });

  it('shows hidden players as a generic name', () => {
    let s = onQuestion();
    s = E.addBuzz(s, { id: 'a', at: 1 });
    s = E.toggleHidden(s, 'a');
    const pub = E.toPublic(s, steps, players, 1);
    expect(pub.question?.queue[0].nick).toBe(E.HIDDEN_NICK);
    expect(pub.players.map((p) => p.id)).toEqual(['b', 'c']);
  });

  it('keeps a buzzer\'s name after their phone leaves the room', () => {
    let s = onQuestion();
    s = E.addBuzz(s, { id: 'a', at: 1 });
    const stillHere = players.filter((p) => p.id !== 'a');
    const pub = E.toPublic(s, steps, stillHere, 1, players);
    expect(pub.question?.queue[0].nick).toBe(players.find((p) => p.id === 'a')!.nick);
    expect(pub.players.map((p) => p.id)).toEqual(['b', 'c']);
  });
});

describe('votes', () => {
  const onVote = () => E.goTo(E.initialState(), 1, steps.length);

  it('hides counts until revealed and lets players change their pick', () => {
    let s = E.startVote(onVote(), 30, 1000);
    s = E.castVote(s, 'a', 0, 2, 1100);
    s = E.castVote(s, 'b', 1, 2, 1100);
    s = E.castVote(s, 'a', 1, 2, 1200);
    expect(E.toPublic(s, steps, players, 1).vote?.counts).toBeNull();
    s = E.revealVote(E.closeVote(s));
    const pub = E.toPublic(s, steps, players, 2).vote;
    expect(pub?.counts).toEqual([0, 2]);
    expect(pub?.winner).toBe(1);
  });

  it('rejects votes after the timer, before start, or out of range', () => {
    let s = onVote();
    s = E.castVote(s, 'a', 0, 2, 0);
    expect(s.vote.ballots).toEqual({});
    s = E.startVote(s, 10, 0);
    s = E.castVote(s, 'a', 5, 2, 1);
    s = E.castVote(s, 'b', 0, 2, 20_000);
    expect(s.vote.ballots).toEqual({});
  });

  it('breaks ties toward the earlier film and reports no winner with no votes', () => {
    expect(E.winnerOf([2, 2, 1])).toBe(0);
    expect(E.winnerOf([0, 0])).toBeNull();
  });
});
