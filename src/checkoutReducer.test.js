import { describe, expect, it } from 'vitest';
import { checkoutReducer, initialCheckoutState } from './checkoutReducer.js';

const run = (actions, state = initialCheckoutState) => actions.reduce(checkoutReducer, state);
const promo = { code: 'SAVE10', label: '10% off', discount: 2.5 };

describe('checkoutReducer', () => {
  it('updates one card field and clears only that field’s error', () => {
    const start = { ...initialCheckoutState, fieldErrors: { name: 'Required', cvv: 'Required' } };
    const next = checkoutReducer(start, { type: 'field_changed', field: 'name', value: 'Ada' });
    expect(next.card).toEqual({ name: 'Ada', number: '', expiry: '', cvv: '' });
    expect(next.fieldErrors.name).toBeUndefined();
    expect(next.fieldErrors.cvv).toBe('Required');

    const after = checkoutReducer(next, { type: 'field_changed', field: 'cvv', value: '123' });
    expect(after.fieldErrors.cvv).toBeUndefined();
  });

  it('typing in one field leaves other fields’ errors alone', () => {
    const start = { ...initialCheckoutState, fieldErrors: { name: 'Required', number: 'Invalid' } };
    const next = checkoutReducer(start, { type: 'field_changed', field: 'number', value: '4242' });
    expect(next.fieldErrors).toEqual({ name: 'Required', number: undefined });
  });

  it('never changes the state it was given', () => {
    const start = structuredClone(initialCheckoutState);
    const next = checkoutReducer(start, { type: 'field_changed', field: 'number', value: '4242' });
    expect(start).toEqual(initialCheckoutState);
    expect(next).not.toBe(start);
    expect(next.card).not.toBe(start.card);
  });

  it('shows field errors and a banner when the form is invalid, without paying', () => {
    const next = checkoutReducer(initialCheckoutState, { type: 'submit_invalid', errors: { cvv: 'Enter a 3 or 4 digit CVV.' } });
    expect(next.fieldErrors).toEqual({ cvv: 'Enter a 3 or 4 digit CVV.' });
    expect(next.error).toBe('Please correct the highlighted card details.');
    expect(next.paying).toBe(false);
  });

  it('starting payment clears old errors and sets paying', () => {
    const next = run([
      { type: 'submit_invalid', errors: { name: 'Required' } },
      { type: 'pay_started' },
    ]);
    expect(next).toMatchObject({ paying: true, error: '', fieldErrors: {} });
  });

  it('a declined card shows the message and lets the shopper try again', () => {
    const next = run([{ type: 'pay_started' }, { type: 'pay_failed', message: 'Card declined.' }]);
    expect(next).toMatchObject({ paying: false, error: 'Card declined.', fieldErrors: {} });
  });

  it('server field errors are shown under the matching inputs', () => {
    const next = run([{ type: 'pay_started' }, { type: 'pay_failed', message: 'Check card', fields: { expiry: 'Expired' } }]);
    expect(next.fieldErrors).toEqual({ expiry: 'Expired' });
    expect(next.paying).toBe(false);
  });

  it('a coupon rejected at payment time is removed and explained', () => {
    const next = run([
      { type: 'promo_applied', promo },
      { type: 'pay_started' },
      { type: 'pay_failed', message: 'Code expired', fields: { coupon: 'Code expired' } },
    ]);
    expect(next.promo).toBeNull();
    expect(next.promoError).toBe('Code expired');
    expect(next.fieldErrors).toEqual({}); // card fields stay untouched
  });

  it('applies a promo code: checking, then applied with the input cleared', () => {
    const checking = run([{ type: 'promo_input_changed', value: 'save10' }, { type: 'promo_check_started' }]);
    expect(checking).toMatchObject({ checkingPromo: true, promoInput: 'save10' });
    const applied = checkoutReducer(checking, { type: 'promo_applied', promo });
    expect(applied).toMatchObject({ checkingPromo: false, promo, promoInput: '' });
  });

  it('a rejected promo code keeps what was typed and shows the error', () => {
    const next = run([
      { type: 'promo_input_changed', value: 'NOPE' },
      { type: 'promo_check_started' },
      { type: 'promo_failed', message: 'That code isn’t valid.' },
    ]);
    expect(next).toMatchObject({ checkingPromo: false, promoInput: 'NOPE', promoError: 'That code isn’t valid.', promo: null });
  });

  it('typing clears a promo error, and an empty code asks for one', () => {
    const empty = checkoutReducer(initialCheckoutState, { type: 'promo_empty' });
    expect(empty.promoError).toBe('Enter a promo code.');
    expect(checkoutReducer(empty, { type: 'promo_input_changed', value: 'S' }).promoError).toBe('');
  });

  it('removing a promo clears it', () => {
    expect(run([{ type: 'promo_applied', promo }, { type: 'promo_removed' }])).toMatchObject({ promo: null, promoError: '' });
  });

  it('throws on an unknown action, so typos fail loudly', () => {
    expect(() => checkoutReducer(initialCheckoutState, { type: 'pay_strated' })).toThrow('Unknown checkout action');
  });
});
