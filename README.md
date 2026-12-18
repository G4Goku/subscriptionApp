# Netflix clone with Stripe subscriptions

A streaming-service clone where only paying members can open the catalogue. It is built to show a complete **Stripe Billing** integration (Checkout, webhooks, the customer portal and invoices) behind a **React** UI modelled on Netflix.

- **Client:** React 18, React Router 6, axios, react-toastify, hand-written CSS
- **Server:** Node, Express, MongoDB (Mongoose), Stripe, JWT, Joi
- **Catalogue:** [TMDB](https://www.themoviedb.org/) for titles, artwork and trailers

## What it does

| Visitor | Signed in, no plan | Member |
| --- | --- | --- |
| Landing page, sign up, sign in | Plan picker, Stripe Checkout, account page | Browse (Home, TV Shows, Movies), title details with trailer, player, search, My List, account and billing |

- **Plans** are priced live from Stripe and laid out cheapest first.
- **Checkout** is Stripe-hosted. The card never touches this server.
- **Access** is enforced by the API, not only by the UI. Every catalogue and My List request goes through a `requireSubscription` middleware and gets `402 SUBSCRIPTION_REQUIRED` without an active plan. The React route guards apply the same rule, so people without a plan never see an empty shell.
- **Account page:** the plan, its status, the next payment date or end date, and the card on file. *Change plan*, *Update payment method* and *Cancel membership* each open the Stripe customer portal **at that screen** (portal `flow_data` deep links). Billing history shows Stripe invoices with hosted and PDF links.
- **Failed payments:** when Stripe marks a membership `past_due`, watching pauses and the account page asks for a new card.

## How the Stripe integration works

```mermaid
sequenceDiagram
    participant U as Browser
    participant C as React client
    participant S as Express API
    participant ST as Stripe

    U->>C: Sign up
    C->>S: POST /user/register
    S->>ST: customers.create
    C->>S: POST /subscription/createSubscription {priceId}
    S->>ST: checkout.sessions.create (mode: subscription)
    S-->>C: Checkout url
    C->>ST: redirect to Checkout, customer pays
    ST-->>C: redirect to /subscription/success?session_id=…
    C->>S: POST /subscription/confirmSubscription
    S->>ST: re-read session and subscriptions
    S-->>C: isSubscribed: true
    ST--)S: webhooks (subscription updated or deleted, invoice paid or failed)
    S->>ST: re-read subscriptions, store snapshot
```

Design decisions worth calling out:

1. **Stripe is the source of truth.** The user document stores a *snapshot* of the current subscription. Every path that learns something may have changed calls one function, `syncUser`: a webhook, the checkout confirmation, the account page, or the access gate. It re-reads the customer's subscriptions from Stripe instead of trusting an event payload. Webhooks can arrive late, twice or out of order, and the stored state is still correct.
2. **Webhooks are verified** with `stripe.webhooks.constructEvent` against the raw request body. The webhook route is mounted before `express.json()` for that reason.
3. **The app works without webhooks.** The success page confirms the checkout server-side, by re-fetching the session and checking its customer and payment status. The access gate also resyncs once before refusing. A local setup without the Stripe CLI still behaves correctly; webhooks are needed for changes made outside the app, such as renewals, failed payments and cancellations at period end.
4. **No double billing.** A second checkout is refused with `409` while the customer has an `active`, `trialing`, `past_due`, `unpaid` or `paused` subscription. Plan changes go through the portal, which prorates.
5. **Access rule** (`server/utils/subscription.js`): the status must be `active` or `trialing`, and the stored period end must not be more than an hour in the past. A cancellation at period end keeps access until that date.
6. **Seeded plans:** prices are found by lookup key (`netflix_basic_monthly` and so on). Other products in the same Stripe account do not appear in the plan picker.

## Running it locally

**Prerequisites:** Node 22+, MongoDB on `localhost:27017` (or a MongoDB Atlas URL), a [Stripe](https://dashboard.stripe.com/register) account in test mode, a [TMDB API key](https://www.themoviedb.org/settings/api), and optionally the [Stripe CLI](https://docs.stripe.com/stripe-cli) for webhooks.

```bash
# 1. server
cd server
cp .env.example .env          # fill in JWT_TOKEN, STRIPE_SECRET_KEY, MOVIE_DB_API_KEY
npm install
npm run seed:stripe           # creates Basic / Standard / Premium and a portal configuration
                              # copy the printed STRIPE_PORTAL_CONFIGURATION_ID into .env
npm run dev                   # http://localhost:5000

# 2. webhooks (separate terminal, optional but recommended)
stripe listen --forward-to localhost:5000/api/v1/netflixClone/subscription/webhook
                              # copy the printed whsec_… into STRIPE_WEBHOOK_SECRET, restart the server

# 3. client
cd client
cp .env.example .env
npm install
npm start                     # http://localhost:3000
```

### Test cards

| Card | Result |
| --- | --- |
| `4242 4242 4242 4242` | Succeeds |
| `4000 0025 0000 3155` | Asks for 3D Secure authentication |
| `4000 0000 0000 0341` | Attaches, then fails on the next charge (use it in the portal to see `past_due`) |

Use any future expiry date, any CVC and any postcode. To watch the full lifecycle without waiting a month, use a [Stripe test clock](https://docs.stripe.com/billing/testing/test-clocks), or run `stripe trigger invoice.payment_failed`.

### Tests

```bash
cd server && npm test          # access rules and Stripe object mapping (node:test)
cd client && CI=true npm test  # route guards and redirects (Jest + Testing Library)
```

## API

All paths are under `/api/v1/netflixClone`. Authenticated routes take the header `x-auth-token: Bearer <jwt>`.

| Method | Path | Auth | |
| --- | --- | --- | --- |
| POST | `/user/register` | none | Create the account and its Stripe customer |
| POST | `/user/login` | none | |
| GET | `/user/me` | user | Profile and access (`isSubscribed`, `subscription`) |
| GET | `/subscription/listPrices` | user | Plans, cheapest first |
| POST | `/subscription/createSubscription` | user | `{ priceId }` → Checkout url |
| POST | `/subscription/confirmSubscription` | user | `{ sessionId }` → verifies the checkout |
| GET | `/subscription/status` | user | Resyncs with Stripe and returns access |
| POST | `/subscription/portal` | user | `{ flow?: "change_plan" \| "cancel" \| "payment_method" }` → portal url |
| GET | `/subscription/invoices` | user | Billing history |
| POST | `/subscription/webhook` | Stripe signature | Webhook endpoint |
| GET | `/movie/list?row=` | member | One catalogue row, such as `trending` or `originals` |
| GET | `/movie/details/:mediaType/:id` | member | Details, trailer, cast, recommendations |
| GET | `/movie/search?query=` | member | |
| GET, POST, DELETE | `/my-list`, `/my-list/:mediaType/:id` | member | My List |

## Project layout

```
server/
  app.js                         Express setup; raw-body webhook route mounted first
  config/stripe.js               single Stripe client, pinned API version
  controller/                    HTTP handlers (auth, subscription + webhook, catalogue, my list)
  middleware/auth.js             auth and requireSubscription
  service/subscription.service.js  Checkout, portal, invoices, syncUser
  service/movies.sevice.js       TMDB rows (whitelisted), details, search, in-memory cache
  utils/subscription.js          pure access rules (unit tested)
  scripts/seed-stripe.js         creates plans and the portal configuration
client/src/
  context/AuthContext.js         session, access and refresh after checkout or portal
  components/routing/Guards.js   RequireAuth, RequireSubscription, PublicOnly
  pages/signup/                  plan intro and plan picker
  pages/subscription/            Checkout success and cancel
  pages/account/Account.js       membership, portal deep links, invoices
  pages/netflix/                 browse, my list, search, player
  components/browse/             nav, hero, rows, title cards, details modal
```

## Notes

This is a portfolio project, not affiliated with Netflix. Titles, images and trailers come from TMDB and YouTube. The "player" plays each title's official trailer.
