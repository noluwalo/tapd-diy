// api/checkout.js
// Creates a Stripe Checkout Session for a given cart.
// Exposed as a plain async function so it can be called from Express
// (or any other Node server). No framework coupling.
//
// Required env var:  STRIPE_SECRET_KEY   (sk_test_... or sk_live_...)
//
// ⚠️  SECURITY NOTE
// This sample trusts the client-sent price. For a real shop you should
// look prices up server-side from a database, or pre-create products in
// Stripe and only send stable price IDs from the client.

import Stripe from 'stripe';

let _stripe;
function stripe() {
  if (!_stripe) {
    if (!process.env.STRIPE_SECRET_KEY) {
      const err = new Error('STRIPE_SECRET_KEY is not configured on the server.');
      err.status = 500;
      throw err;
    }
    _stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
      apiVersion: '2024-06-20',
    });
  }
  return _stripe;
}

export async function createCheckoutSession({ items, origin }) {
  if (!Array.isArray(items) || items.length === 0) {
    const err = new Error('Cart is empty or malformed.');
    err.status = 400;
    throw err;
  }

  // Build Stripe line items from the cart
  const line_items = items.map((item) => {
    const price = Number(item.price);
    if (!item.name || !Number.isFinite(price) || price <= 0) {
      const err = new Error(`Invalid item: ${JSON.stringify(item)}`);
      err.status = 400;
      throw err;
    }
    return {
      price_data: {
        currency: 'usd',
        product_data: {
          name: item.name,
          description: item.variant || undefined,
          metadata: { sku: item.sku || '' },
        },
        unit_amount: Math.round(price * 100),
      },
      quantity: Math.max(1, parseInt(item.qty, 10) || 1),
    };
  });

  const base = process.env.ALLOWED_ORIGIN || origin;

  return stripe().checkout.sessions.create({
    mode: 'payment',
    line_items,
    shipping_address_collection: {
      allowed_countries: ['GB', 'US', 'CA', 'NL', 'DE', 'FR', 'IE', 'AU', 'NZ'],
    },
    shipping_options: [
      {
        shipping_rate_data: {
          type: 'fixed_amount',
          fixed_amount: { amount: 800, currency: 'usd' },
          display_name: 'Standard (5–8 days)',
          delivery_estimate: {
            minimum: { unit: 'business_day', value: 5 },
            maximum: { unit: 'business_day', value: 8 },
          },
        },
      },
      {
        shipping_rate_data: {
          type: 'fixed_amount',
          fixed_amount: { amount: 2200, currency: 'usd' },
          display_name: 'Express (2–3 days)',
          delivery_estimate: {
            minimum: { unit: 'business_day', value: 2 },
            maximum: { unit: 'business_day', value: 3 },
          },
        },
      },
    ],
    success_url: `${base}/?success=true&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${base}/?canceled=true`,
    automatic_tax: { enabled: false },
  });
}
