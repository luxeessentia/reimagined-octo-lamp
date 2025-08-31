// assets/js/site.js - loads header/footer partials, promo slider, shop & product rendering, cart, reviews (demo)

async function includePartial(selector, url){
  const el = document.querySelector(selector);
  if(!el) return;
  try{
    const r = await fetch(url);
    el.innerHTML = await r.text();
  } catch(e){
    console.warn("Could not load partial", url, e);
  }
}

/* Promo slider logic */
function initPromoSlider(){
  const promo = document.querySelector(".promo-banner");
  if(!promo) return;
  const slides = Array.from(promo.querySelectorAll(".promo-slide"));
  let idx = 0;
  function show(i){
    slides.forEach((s, j)=> s.style.display = j===i ? "flex" : "none");
  }
  show(0);
  let interval = setInterval(()=>{ idx = (idx+1) % slides.length; show(idx); }, 4000);
  const next = promo.querySelector(".promo-next");
  const prev = promo.querySelector(".promo-prev");
  if(next){ next.addEventListener("click", ()=>{ idx=(idx+1)%slides.length; show(idx); clearInterval(interval); interval=setInterval(()=>{ idx=(idx+1)%slides.length; show(idx); },4000); });}
  if(prev){ prev.addEventListener("click", ()=>{ idx=(idx-1+slides.length)%slides.length; show(idx); clearInterval(interval); interval=setInterval(()=>{ idx=(idx+1)%slides.length; show(idx); },4000); });}
}

/* Load products.json once */
let PRODUCTS = null;
async function loadProducts(){
  if(PRODUCTS) return PRODUCTS;
  const res = await fetch("/products.json");
  PRODUCTS = await res.json();
  return PRODUCTS;
}

/* Render shop grid into #shop-grid */
async function renderShopGrid(){
  const grid = document.getElementById("shop-grid");
  if(!grid) return;
  const products = await loadProducts();
  grid.innerHTML = "";
  products.forEach(p=>{
    const div = document.createElement("article");
    div.className = "card";
    div.innerHTML = `<img src="${p.images[0]}" alt="${p.title}"><h4>${p.title}</h4><div class="price">$${(p.price_cents/100).toFixed(2)}</div>
      <div style="margin-top:8px"><a class="btn secondary" href="/product.html?id=${encodeURIComponent(p.id)}">View</a> <button class="btn" data-add="${p.id}">Add to Cart</button></div>`;
    grid.appendChild(div);
  });
}

/* Render product page based on ?id= */
async function renderProductPage(){
  const host = document.querySelector(".product-host");
  if(!host) return;
  const qs = new URLSearchParams(location.search); const id = qs.get("id");
  const products = await loadProducts();
  const p = products.find(x=>x.id===id);
  if(!p){ host.innerHTML = "<p>Product not found.</p>"; return; }
  host.innerHTML = `<div class="product-page">
    <div class="product-gallery">${p.images.map(src=>`<img src="${src}" alt="${p.title}">`).join("")}</div>
    <aside>
      <h2>${p.title}</h2>
      <div class="price">$${(p.price_cents/100).toFixed(2)}</div>
      <p>${p.description}</p>
      <div style="margin-top:12px">
        <label>Color <select>${(p.colors||["Default"]).map(c=>`<option>${c}</option>`).join("")}</select></label>
        <label style="margin-left:8px">Size <select>${(p.sizes && p.sizes.length)? p.sizes.map(s=>`<option>${s}</option>`).join("") : `<option>One Size</option>`}</select></label>
      </div>
      <div style="margin-top:12px">
        <button class="btn" data-add="${p.id}">Add to Cart</button>
        <button class="btn secondary wishlist" data-wish="${p.id}">♥ Wishlist</button>
      </div>
      <hr style="margin:16px 0">
      <h3>Reviews</h3>
      <div id="product-reviews"></div>
      <form id="submitReview">
        <input id="rv-name" placeholder="Your name" required style="width:100%;padding:8px;margin-bottom:8px">
        <select id="rv-rating" required style="width:100%;padding:8px;margin-bottom:8px">
          <option value="5">⭐⭐⭐⭐⭐</option><option value="4">⭐⭐⭐⭐</option><option value="3">⭐⭐⭐</option><option value="2">⭐⭐</option><option value="1">⭐</option>
        </select>
        <textarea id="rv-text" placeholder="Write your review" required style="width:100%;padding:8px;margin-bottom:8px"></textarea>
        <button class="btn" type="submit">Submit Review</button>
      </form>
    </aside>
  </div>`;

  // load product reviews
  loadReviews(p.id);

  // review submit
  const form = document.getElementById("submitReview");
  form?.addEventListener("submit", async (e)=>{
    e.preventDefault();
    const payload = { productId: p.id, name: document.getElementById("rv-name").value, rating: Number(document.getElementById("rv-rating").value), review: document.getElementById("rv-text").value };
    const r = await fetch("/api/reviews", { method:"POST", headers:{"Content-Type":"application/json"}, body: JSON.stringify(payload) });
    const j = await r.json();
    if(j.ok){ alert("Thanks — review submitted."); loadReviews(p.id); form.reset(); } else alert("Error: "+(j.error||"unknown"));
  });
}

/* Reviews loader */
async function loadReviews(productId){
  const container = document.getElementById("product-reviews");
  if(!container) return;
  const params = productId ? `?productId=${encodeURIComponent(productId)}` : "";
  const res = await fetch("/api/reviews" + params);
  const json = await res.json();
  if(!json.ok){ container.innerHTML = "<p>No reviews.</p>"; return; }
  container.innerHTML = "";
  json.data.forEach(r=>{
    const d = document.createElement("div");
    d.style.borderBottom="1px solid #eee"; d.style.padding="8px 0";
    const when = new Date(r.created_at).toLocaleDateString();
    d.innerHTML = `<strong>${r.name}</strong> — ${"⭐".repeat(r.rating)} <div style="color:#444">${r.review}</div><div style="font-size:12px;color:#888">${when}</div>`;
    container.appendChild(d);
  });
}

/* CART (localStorage) */
const CART_KEY="luxe_cart_v1";
function getCart(){ try{ return JSON.parse(localStorage.getItem(CART_KEY)) || []; }catch{return []} }
function saveCart(c){ localStorage.setItem(CART_KEY, JSON.stringify(c)); updateCartBadge(); }
function addToCartById(id, qty=1){
  const products = PRODUCTS || [];
  const p = products.find(x=>x.id===id);
  if(!p){ alert("Product not found"); return; }
  const cart = getCart();
  const found = cart.find(i=>i.id===id);
  if(found) found.qty += qty; else cart.push({ id:id, qty:qty });
  saveCart(cart);
  alert("Added to cart");
}
function updateCartBadge(){
  const badge = document.querySelector(".cart-badge");
  if(!badge) return;
  const total = getCart().reduce((s,i)=>s+i.qty,0);
  badge.textContent = total;
}

/* Add to cart delegation */
document.addEventListener("click", async (e)=>{
  const btn = e.target.closest("[data-add]");
  if(btn){
    const id = btn.getAttribute("data-add");
    const products = await loadProducts();
    PRODUCTS = products;
    addToCartById(id,1);
    return;
  }
});

/* Checkout button on cart page */
async function initCartPage(){
  const container = document.getElementById("cart-items");
  if(!container) return;
  const cart = getCart();
  if(cart.length===0){ container.innerHTML = "<p>Your cart is empty.</p>"; document.getElementById("cart-subtotal") && (document.getElementById("cart-subtotal").textContent="$0.00"); return; }
  const products = await loadProducts();
  let subtotal=0;
  container.innerHTML = "";
  for(const item of cart){
    const p = products.find(x=>x.id===item.id);
    const row = document.createElement("div");
    row.style.display="flex"; row.style.gap="12px"; row.style.alignItems="center"; row.style.marginBottom="12px";
    row.innerHTML = `<img src="${p.images[0]}" style="width:80px;height:80px;object-fit:cover;border-radius:8px"><div><strong>${p.title}</strong><div>$${(p.price_cents/100).toFixed(2)}</div><div>Qty: ${item.qty}</div></div>`;
    container.appendChild(row);
    subtotal += p.price_cents * item.qty;
  }
  document.getElementById("cart-subtotal").textContent = `$${(subtotal/100).toFixed(2)}`;
  document.getElementById("checkout-btn")?.addEventListener("click", async ()=>{
    // send cart ids+qty to serverless checkout
    const payload = { items: cart.map(i=>({ id: i.id, quantity: i.qty })) };
    const r = await fetch("/api/create-checkout-session", { method:"POST", headers:{"Content-Type":"application/json"}, body: JSON.stringify(payload) });
    const j = await r.json();
    if(j.url){ window.location = j.url; } else alert("Checkout error: "+(j.error||"unknown"));
  });
}

/* Load header/footer and init */
document.addEventListener("DOMContentLoaded", async ()=>{
  await includePartial("#site-header", "/partials/header.html");
  await includePartial("#site-footer", "/partials/footer.html");
  initPromoSlider();
  // render shop grid if present
  await renderShopGrid();
  // render product page if present
  await renderProductPage();
  // init cart page
  await initCartPage();
  // update cart badge
  updateCartBadge();
});
