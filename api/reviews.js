import fs from "fs/promises";
const REVIEWS_FILE = new URL("../data/reviews.json", import.meta.url);

async function readReviews(){
  try { const raw = await fs.readFile(REVIEWS_FILE, "utf8"); return JSON.parse(raw); } catch(e){ return []; }
}
async function writeReviews(data){ await fs.writeFile(REVIEWS_FILE, JSON.stringify(data, null, 2), "utf8"); }

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", req.headers.origin || "*");
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  if(req.method === "OPTIONS") return res.status(200).end();

  if(req.method === "GET"){
    const { productId } = req.query || {};
    const data = await readReviews();
    const out = productId ? data.filter(r => r.product_id === productId) : data.sort((a,b)=> new Date(b.created_at) - new Date(a.created_at));
    return res.status(200).json({ ok:true, data: out });
  }

  if(req.method === "POST"){
    const body = req.body || {};
    const name = String(body.name || "").trim();
    const rating = Number(body.rating || 0);
    const review = String(body.review || "").trim();
    const productId = body.productId || null;
    if(!name || !review || !rating) return res.status(400).json({ ok:false, error:"Missing fields" });
    const data = await readReviews();
    const entry = { id: "r_"+(Date.now()), product_id: productId, name, rating, review, created_at: new Date().toISOString(), source: "site" };
    data.push(entry);
    await writeReviews(data);
    return res.status(200).json({ ok:true, data: entry });
  }

  res.status(405).json({ ok:false });
}
