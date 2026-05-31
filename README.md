# tapd.diy

Single-page storefront for hand-built mechanical keyboards. Static frontend + Express server + Stripe Checkout. Deployable to Railway in ~5 minutes.

## Architecture

```
┌───────────────────┐      ┌─────────────────────────┐      ┌──────────────┐
│   index.html      │ POST │  server.js              │ API  │   Stripe     │
│ (cart in          │ ───▶ │  /api/checkout          │ ───▶ │   Checkout   │
│  localStorage)    │      │  (Express on Railway)   │      │              │
└───────────────────┘      └─────────────────────────┘      └──────────────┘
         ▲                                                          │
         │              redirect to hosted checkout                 │
         └──────────────────────────────────────────────────────────┘
```

## File map

```
.
├── server.js               # Express server: static + /api/checkout
├── public/
│   ├── index.html          # the whole frontend
│   └── logo.png            # tap'd crab logo
├── api/
│   └── checkout.js         # createCheckoutSession() — Stripe call
├── package.json
├── .env.example            # copy to .env for local dev
├── .gitignore
└── README.md
```

## Deploy to Railway (full workflow)

### 1. Push to GitHub

From this folder:

```bash
git init
git add .
git commit -m "Initial commit"
```

Then create the repo and push. If you have the GitHub CLI:

```bash
gh repo create tapd-diy --private --source=. --remote=origin --push
```

Otherwise, create an empty repo at github.com/new (don't add a README or .gitignore — this folder already has both), then:

```bash
git remote add origin https://github.com/YOUR_USERNAME/tapd-diy.git
git branch -M main
git push -u origin main
```

### 2. Deploy on Railway

1. Go to [railway.app](https://railway.app) and sign in (with GitHub is easiest).
2. Click **New Project → Deploy from GitHub repo**.
3. Pick `tapd-diy`. Railway auto-detects Node, runs `npm install`, and starts `npm start`.
4. Once the deploy is green, click the service → **Settings** → **Networking** → **Generate Domain**. You'll get something like `tapd-diy-production.up.railway.app`.

### 3. Add your Stripe key

1. Stripe dashboard → [API keys](https://dashboard.stripe.com/test/apikeys) → copy the **Secret key** (`sk_test_...` while you're developing).
2. In Railway, open your service → **Variables** tab → **New Variable**:
   - Name: `STRIPE_SECRET_KEY`
   - Value: `sk_test_...`
3. Railway auto-redeploys with the new variable.

### 4. Test

Visit your Railway URL. Add an item, hit checkout. Use Stripe's test card:

| Number              | Expiry         | CVC      | Postcode  |
|---------------------|----------------|----------|-----------|
| `4242 4242 4242 4242` | any future date | any 3 digits | any |

You'll land back on the site with a "Order placed" toast and a cleared cart.

### 5. Update the GitHub footer link

Edit `public/index.html` and find the footer line with `github.com/YOUR_USERNAME/tapd-diy` — replace `YOUR_USERNAME` with your real handle, commit, push. Railway auto-redeploys.

## Local development

```bash
npm install
cp .env.example .env
# edit .env and paste your sk_test_... key
npm run dev      # auto-restarts on file changes
# open http://localhost:3000
```

The `dev` script uses Node 18+'s built-in `--watch` flag, no nodemon needed.

> **Note:** Express doesn't load `.env` automatically. For local dev, either `export STRIPE_SECRET_KEY=sk_test_...` in your shell before `npm run dev`, or install `dotenv` and import it at the top of `server.js`. I left this out to keep dependencies minimal — Railway sets env vars directly, so it doesn't matter in production.

## Going live

1. Swap `sk_test_...` for `sk_live_...` in Railway's Variables tab.
2. Add a webhook for `checkout.session.completed` (in Stripe dashboard → Developers → Webhooks) pointing at `https://your-domain/api/webhook` — you'll need to add that route to `server.js` first. Until then, you'll just see paid orders in the Stripe dashboard.
3. Decide on tax: this project ships with `automatic_tax: false`. Enable Stripe Tax in your dashboard and flip the flag in `api/checkout.js` if you want it.
4. (Optional) Replace the Tailwind CDN with a precompiled stylesheet. The CDN works but logs a dev warning and ships the JIT compiler to every visitor.
5. (Optional) Point your own domain at Railway: service → Settings → Custom Domain.

## What's NOT included (yet)

- **No fulfilment** — Stripe collects payment and shipping, but nothing notifies you about the order beyond Stripe's email. Add a `checkout.session.completed` webhook when ready.
- **No inventory tracking** — product cards don't decrement on purchase.
- **No accounts / login** — cart is per-browser via localStorage. Stripe collects the email at checkout.
- **No product database** — prices live in the HTML. For more than ~20 SKUs, move to a JSON file or a small DB.

## Security caveat

`api/checkout.js` trusts the client-sent price. A malicious user can change the cart in their browser and check out at $0.01. Fine for prototypes; not fine for production. Two fixes:

- **Stripe Products** — pre-create products in Stripe with `price_xxx` IDs, store IDs in your HTML, send IDs (not prices) to the API.
- **Server-side catalogue** — keep a `products.json` file and look up the canonical price by `sku` server-side. Ignore the client-sent price entirely.

Either change is a 30-minute job. Worth doing before you take real money.

## Credits

Pixel font: [Silkscreen](https://fonts.google.com/specimen/Silkscreen). Body: [Inter](https://rsms.me/inter/). Handwritten: [Caveat](https://fonts.google.com/specimen/Caveat). Icons: [Phosphor](https://phosphoricons.com/). Hosted on [Railway](https://railway.app), payments by [Stripe](https://stripe.com).
