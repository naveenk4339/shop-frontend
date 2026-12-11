import { describe, expect, it } from 'vitest';
import { moveHighlight, splitMatch } from './suggestions.js';

describe('splitMatch', () => {
  it('splits around the match, keeping the original capitals', () => {
    expect(splitMatch('Wireless Noise Cancelling Headphones', 'noise')).toEqual({
      before: 'Wireless ',
      match: 'Noise',
      after: ' Cancelling Headphones',
    });
  });

  it('ignores spaces around the typed text', () => {
    expect(splitMatch('Large Brown Eggs', '  EGG ')).toEqual({ before: 'Large Brown ', match: 'Egg', after: 's' });
  });

  it('bolds only the first match', () => {
    expect(splitMatch('Stainless Steel', 'st')).toEqual({ before: '', match: 'St', after: 'ainless Steel' });
  });

  it('returns the whole text unmatched when there is no match or no query', () => {
    expect(splitMatch('Organic Milk', 'cheese')).toEqual({ before: 'Organic Milk', match: '', after: '' });
    expect(splitMatch('Organic Milk', '   ')).toEqual({ before: 'Organic Milk', match: '', after: '' });
  });

  it('treats special characters as plain text', () => {
    expect(splitMatch('Save 100% now', '0%')).toEqual({ before: 'Save 10', match: '0%', after: ' now' });
    expect(splitMatch('a.b', '.')).toEqual({ before: 'a', match: '.', after: 'b' });
  });
});

describe('moveHighlight', () => {
  it('moves down through the list and back to the box', () => {
    expect(moveHighlight(-1, 1, 3)).toBe(0);
    expect(moveHighlight(0, 1, 3)).toBe(1);
    expect(moveHighlight(2, 1, 3)).toBe(-1); // past the last item: nothing highlighted
  });

  it('moves up, wrapping from the box to the last item', () => {
    expect(moveHighlight(-1, -1, 3)).toBe(2);
    expect(moveHighlight(2, -1, 3)).toBe(1);
    expect(moveHighlight(0, -1, 3)).toBe(-1);
  });

  it('works with one item and with none', () => {
    expect(moveHighlight(-1, 1, 1)).toBe(0);
    expect(moveHighlight(0, 1, 1)).toBe(-1);
    expect(moveHighlight(-1, -1, 1)).toBe(0);
    expect(moveHighlight(-1, 1, 0)).toBe(-1);
    expect(moveHighlight(3, -1, 0)).toBe(-1);
  });
});
