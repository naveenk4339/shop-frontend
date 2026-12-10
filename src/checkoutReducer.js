// All of the checkout page's form state, and every way it can change, in one place.
// The page dispatches what happened ("pay_failed"); this reducer decides what that
// means for the state. It's a pure function, so it can be tested without React.

export const initialCheckoutState = {
  card: { name: '', number: '', expiry: '', cvv: '' },
  fieldErrors: {}, // card field -> message
  error: '', // banner above the card form
  paying: false,
  promoInput: '', // what's typed in the promo box
  promo: null, // { code, label, discount } once the server accepts a code
  promoError: '',
  checkingPromo: false,
};

export function checkoutReducer(state, action) {
  switch (action.type) {
    case 'field_changed':
      return {
        ...state,
        card: { ...state.card, [action.field]: action.value },
        fieldErrors: { ...state.fieldErrors, [action.field]: undefined },
      };

    case 'submit_invalid':
      return { ...state, fieldErrors: action.errors, error: 'Please correct the highlighted card details.' };

    case 'pay_started':
      return { ...state, fieldErrors: {}, error: '', paying: true };

    case 'pay_failed': {
      const next = { ...state, error: action.message, paying: false };
      if (action.fields?.coupon) {
        // The code stopped being valid (e.g. the cart changed): drop it and say why.
        return { ...next, promo: null, promoError: action.fields.coupon };
      }
      if (action.fields) return { ...next, fieldErrors: action.fields };
      return next;
    }

    case 'promo_input_changed':
      return { ...state, promoInput: action.value, promoError: '' };

    case 'promo_empty':
      return { ...state, promoError: 'Enter a promo code.' };

    case 'promo_check_started':
      return { ...state, checkingPromo: true, promoError: '' };

    case 'promo_applied':
      return { ...state, promo: action.promo, promoInput: '', checkingPromo: false };

    case 'promo_failed':
      return { ...state, promoError: action.message, checkingPromo: false };

    case 'promo_removed':
      return { ...state, promo: null, promoError: '' };

    default:
      throw new Error(`Unknown checkout action: ${action.type}`);
  }
}
