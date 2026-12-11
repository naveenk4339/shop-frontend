# shop-frontend

React (Vite) UI for the shop. Talks to the [shop-backend](https://github.com/naveenk4339/shop-backend) API.

Looks and works like a familiar online store:

- **Sign in / create account**, with a "Fill in demo account" button (`demo@shop.com` / `demo123`)
- **Header**: search box with category filter and suggestions as you type (debounced, arrow keys and Enter to pick), account and Sign out, Returns & Orders, cart with item count
- **Departments bar**: All, Today's Deals, Grocery, Electronics, Home & Kitchen, Books
- **Product grid**: star ratings, review counts, deal badges with % off and list price, delivery date, Add to Cart; sort by price or rating
- **Recently viewed**: the home page shows the last products you opened, with Clear history (stored in the browser, cleared on sign out)
- **Product details**: click a product to see its price and savings, rating, "About this item" highlights, delivery date, quantity, Add to Cart and Buy Now
- **Cart page**: quantity dropdown (1–10), Delete, Save for later, Remove all items, subtotal, Proceed to checkout; a **Saved for later** list with Move to cart and Delete
- **Checkout**: promo codes (`SAVE10` = 10% off, `WELCOME5` = $5 off $25+); card payment with validation (test card `4242 4242 4242 4242`; `4000 0000 0000 0002` is declined), item review, order summary, Place your order
- **Order confirmation**: payment approved amount, order number, total items, item table
- **Your Orders**: every past order with View order details; **Cancel order** with a confirm step (simulated refund)

Every button shows a text label.

## Run

Start **shop-backend** first (it listens on http://localhost:4000), then:

```bash
npm install
npm run dev
```

Open http://localhost:5173.

## Tests

```bash
npm test
```

Runs [Vitest](https://vitest.dev) unit tests for the plain JavaScript helpers:

- `src/cardValidation.test.js`: card checks shown before paying (checksum, expiry, CVV, brand) and the card number / expiry formatters
- `src/format.test.js`: prices, discount %, delivery and order dates

The backend has its own tests for the same card rules and the checkout API (`npm test` in shop-backend).

## Configuration

Copy `.env.example` to `.env` to change these:

| Variable       | Used when   | Default                 | Purpose                                    |
| -------------- | ----------- | ----------------------- | ------------------------------------------ |
| `BACKEND_URL`  | `npm run dev` | `http://localhost:4000` | Where the dev proxy sends `/api` requests |
| `VITE_API_URL` | build/deploy | empty (same origin)    | Full URL of the deployed backend           |

For a production build pointing at a hosted backend:

```bash
VITE_API_URL=https://api.example.com npm run build
```

Remember to allow the frontend's address in the backend's `CORS_ORIGIN`.

## Structure

```
src/
  api.js              calls to the backend
  CartContext.jsx     cart shared by every page and the header count
  cardValidation.js   card checks shown before paying
  format.js           prices, dates, discounts
  components/         Header, Layout, ProductCard, RecentlyViewed, Price, Rating, QtySelect, Logo
  pages/              Login, Home, Product, Cart, Checkout, OrderConfirmation, Orders
```

## Continuous integration

GitHub Actions (`.github/workflows/ci.yml`) runs `npm ci`, the tests (`npm test`, when present) and `npm run build` on Node 22 for every pull request and every push to `main`. The result shows as a check on each pull request.
