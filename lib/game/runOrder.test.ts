import { describe, expect, it } from 'vitest';

import { buildRunOrder } from './runOrder';

describe('buildRunOrder', () => {
  it('keeps in-order blocks, shuffles shuffle blocks, and adds votes', () => {
    const order = buildRunOrder(
      [
        { blockType: 'questionBlock', block: { id: 1, name: 'A', playMode: 'inOrder', questions: [1, 2, 3] } },
        { blockType: 'questionBlock', block: { id: 2, name: 'B', playMode: 'shuffle', questions: [{ id: 4 }, { id: 5 }] } },
        { blockType: 'filmVote', voteRound: { id: 7 } },
      ],
      () => 0
    );
    expect(order).toEqual([
      { kind: 'question', questionId: 1, blockName: 'A' },
      { kind: 'question', questionId: 2, blockName: 'A' },
      { kind: 'question', questionId: 3, blockName: 'A' },
      { kind: 'question', questionId: 5, blockName: 'B' },
      { kind: 'question', questionId: 4, blockName: 'B' },
      { kind: 'vote', voteRoundId: 7 },
    ]);
  });
});
