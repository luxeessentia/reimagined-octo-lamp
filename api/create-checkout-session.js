import fs from "fs/promises";
import Stripe from "stripe";
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

export default async function handler(req, res) {
  try {
    if (req.method !== "POST") return res.status(405).json({ error: "Method Not Allowed" });
    const { items = [], customerEmail } = req.body || {};
    if (!Array.isArray(items) || items.length === 0) return res.status(400).json({ error: "Cart empty" });

    // Load products.json from project
    const raw = await fs.readFile(new URL("../products.json", import.meta.url), "utf8");
    const products = JSON.parse(raw);
    const map = Object.fromEntries(products.map(p=>[p.id,p]));

    const line_items = items.map(it=>{
      const p = map[it.id];
      if(!p) throw new Error(`Invalid product id: ${it.id}`);
      const qty = Math.max(1, Number(it.quantity||1));
      return {
        price_data: {
          currency: p.currency || "usd",
          product_data: { name: p.title, description: p.description || undefined, images: (p.images||[]).slice(0,8), metadata: { product_id: p.id } },
          unit_amount: Number(p.price_cents)
        },
        quantity: qty
      };
    });

    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      payment_method_types: ["card"],
      line_items,
      customer_email: customerEmail || undefined,
      shipping_address_collection: { allowed_countries: ["US"] },
      billing_address_collection: "auto",
      allow_promotion_codes: true,
      success_url: `${req.headers.origin}/products/success.html?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${req.headers.origin}/products/cancel.html`
    });

    res.status(200).json({ url: session.url, id: session.id });
  } catch (err) {
    console.error("Checkout error:", err);
    res.status(500).json({ error: err.message || "Server error" });
  }
}
