const photoSelected={},sizeSelected={},partSelected={};
function picks(p){return (p.components||[]).map(c=>({id:c.id,color:c.colors[partSelected[p.id]?.[c.id]||0]?.name||c.colors[0].name}))}
function choosePart(id,part,i){(partSelected[id]??={})[part]=i;renderProducts()}
function partMarkup(p){return p.components.map(c=>{const i=partSelected[p.id]?.[c.id]||0;return `<div class="part-palette"><span>${esc(c.name)}: ${esc(c.colors[i]?.name||c.colors[0].name)}</span><div class="swatches">${c.colors.map((x,j)=>`<button type="button" class="swatch ${i===j?"selected":""}" style="background:${esc(x.hex)}" title="${esc(x.name)}" aria-label="${esc(c.name+": "+x.name)}" aria-pressed="${i===j}" onclick="choosePart('${esc(p.id)}','${esc(c.id)}',${j})"></button>`).join("")}</div></div>`}).join("")}
function colorLabel(p,line){return p?.components?.length?p.components.map(c=>c.name+": "+(line.componentColors||[]).find(x=>x.id===c.id)?.color).join(" / "):line.color}
function validColors(p,line){if(p.components?.length)return Array.isArray(line.componentColors)&&line.componentColors.length===p.components.length&&p.components.every(c=>line.componentColors.filter(x=>x?.id===c.id&&c.colors.some(y=>y.name===x.color)).length===1);return p.colors?.length?p.colors.some(c=>c.name===line.color):line.color==="Стандартний"}
function cartKey(p,line){return encodeKey(JSON.stringify([p.id,line.variantId||null,p.components?.length?p.components.map(c=>[c.id,line.componentColors.find(x=>x.id===c.id).color]):line.color]))}
function encodeKey(s){return Array.from(new TextEncoder().encode(s),x=>x.toString(16).padStart(2,"0")).join("")}

function chosenSize(p){return (p.variants||[]).find(v=>v.id===sizeSelected[p.id])||p.variants?.[0]||null}
function chooseSize(id,i){const p=products.find(x=>x.id===id);if(p?.variants?.[i]){sizeSelected[id]=p.variants[i].id;renderProducts()}}
function cartSize(p,line){return p?.variants?.find(v=>v.id===line.variantId)||null}
function linePrice(p,line){const v=cartSize(p,line);return v?(v.salePrice??v.price):(p?.price??0)}
function validCartLine(x){const p=products.find(p=>p.id===x.id);return !!p&&p.available!==false&&validColors(p,x)&&(!p.variants?.length?!x.variantId:!!cartSize(p,x))&&Number.isInteger(x.qty)&&x.qty>0&&x.qty<=99&&/^[a-zA-Z0-9_-]+$/.test(x.key)}

function cropStyle(p,url){const c=p.crops?.[url];if(!c)return "";const bound=(n,min,max,fallback)=>typeof n==="number"&&Number.isFinite(n)?Math.max(min,Math.min(max,n)):fallback;const x=bound(c.x,0,100,50),y=bound(c.y,0,100,50),z=bound(c.zoom,1,3,1);return "object-fit:"+(c.mode==="cover"?"cover":"contain")+";object-position:"+x+"% "+y+"%;transform:scale("+z+");transform-origin:"+x+"% "+y+"%";}
function productPhotos(p){return p.images?.length?p.images:(p.image?[p.image]:[])}
function nextPhoto(id,n,step=1){photoSelected[id]=((photoSelected[id]||0)+step+n)%n;renderProducts()}
let lightboxProduct=null,lightboxIndex=0;
function openPhoto(id){const p=products.find(x=>x.id===id);if(!p||!productPhotos(p).length)return;lightboxProduct=p;lightboxIndex=photoSelected[id]||0;const d=document.getElementById("photo-dialog");showLightbox();d.showModal()}
function showLightbox(){const photos=productPhotos(lightboxProduct);const d=document.getElementById("photo-dialog");d.querySelector("img").src=photos[lightboxIndex];d.querySelector("img").alt=lightboxProduct.name;d.querySelector(".gallery-count").textContent=(lightboxIndex+1)+" / "+photos.length;d.querySelectorAll(".gallery-arrow").forEach(b=>b.hidden=photos.length<2)}
function moveLightbox(step){if(!lightboxProduct)return;const n=productPhotos(lightboxProduct).length;lightboxIndex=(lightboxIndex+step+n)%n;showLightbox()}
function closePhoto(){document.getElementById("photo-dialog").close()}
const esc=s=>String(s??"").replace(/[&<>"\x27]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","\x27":"&#39;"}[c]));
let products=[], cart=JSON.parse(localStorage.getItem("plant3d-cart")||"[]"), activeFilter="all", selected={};
let favorites=new Set();
try{const saved=JSON.parse(localStorage.getItem("plant3d-favorites")||"[]");if(Array.isArray(saved))favorites=new Set(saved.filter(x=>typeof x==="string"))}catch{}
function toggleFavorite(id){if(favorites.has(id))favorites.delete(id);else favorites.add(id);try{localStorage.setItem("plant3d-favorites",JSON.stringify([...favorites]))}catch{}renderProducts();document.querySelectorAll(".favorite-button").forEach(b=>{if(b.dataset.id===id)b.focus()})}
const money=n=>new Intl.NumberFormat("uk-UA").format(n)+" ₴";
const $=id=>document.getElementById(id);
async function init(){try{const r=await fetch("/api/products",{cache:"no-store"});const data=await r.json();if(!r.ok)throw Error("Catalog unavailable");products=(data.items||data).map(p=>({...p,price:p.salePrice??p.price}));cart=cart.map(line=>{const p=products.find(x=>x.id===line.id);return typeof line.color==='string'&&line.color.trim().toLowerCase()==='оливковий'&&p?.colors?.some(x=>x.name==='Темно-зелений')?{...line,color:'Темно-зелений'}:line}).filter(validCartLine).map(x=>({...x,key:cartKey(products.find(p=>p.id===x.id),x)}));cart=cart.reduce((a,x)=>{const old=a.find(y=>y.key===x.key);if(old)old.qty=Math.min(99,old.qty+x.qty);else a.push(x);return a},[]);saveCart();renderProducts();renderCart()}catch(e){$("product-grid").innerHTML='<p>Не вдалося завантажити каталог.</p>'}}
function renderProducts(){const favoriteCount=products.filter(p=>p.available!==false&&favorites.has(p.id)).length;$("favorite-count").textContent=favoriteCount;$("header-favorite-count").textContent=favoriteCount;document.querySelector(".header-favorites").classList.toggle("active",activeFilter==="favorites");const list=activeFilter==="all"?products:products.filter(p=>activeFilter==="favorites"?favorites.has(p.id):p.category===activeFilter);$("product-grid").innerHTML=list.filter(p=>p.available!==false).map(p=>{const v=chosenSize(p);const color=(selected[p.id]||0);const photos=productPhotos(p);const photoIndex=photoSelected[p.id]||0;const c=p.colors?.[color]||{name:"Стандартний",hex:"#b8b9a6"};return `<article class="product-card"><div class="product-image" style="position:relative"><button class="favorite-button" type="button" data-id="${esc(p.id)}" aria-pressed="${favorites.has(p.id)}" aria-label="${favorites.has(p.id)?"Видалити з обраного":"Додати до обраного"}: ${esc(p.name)}" onclick="toggleFavorite(this.dataset.id)"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z"/></svg></button>${photos.length?`<img class="product-photo" style="${cropStyle(p,photos[photoIndex]||photos[0])}" src="${esc(photos[photoIndex]||photos[0])}" alt="${esc(p.name)}" loading="lazy" onclick="openPhoto(\x27${esc(p.id)}\x27)"><button class="gallery-expand" type="button" aria-label="Збільшити фото" onclick="openPhoto(\x27${esc(p.id)}\x27)">⤢</button>${photos.length>1?`<button class="gallery-arrow gallery-prev" type="button" aria-label="Попереднє фото" onclick="nextPhoto(\x27${esc(p.id)}\x27,${photos.length},-1)">‹</button><button class="gallery-arrow gallery-next" type="button" aria-label="Наступне фото" onclick="nextPhoto(\x27${esc(p.id)}\x27,${photos.length},1)">›</button><span class="gallery-count">${(photoIndex%photos.length)+1} / ${photos.length}</span>`:""}`:`<div class="product-placeholder">${p.category==="Кашпо"?"plant pot":"plant support"}</div>`}</div><div class="product-info"><div class="product-top"><h3>${esc(p.name)}</h3><span class="price">${money(v?(v.salePrice??v.price):p.price)}</span></div><p class="product-desc">${esc(p.description||"")}</p>${p.variants?.length?`<div class="size-options"><span>Розмір</span><div>${p.variants.map((x,i)=>`<button type="button" class="size-option ${x.id===v.id?"active":""}" aria-pressed="${x.id===v.id}" onclick="chooseSize(\x27${esc(p.id)}\x27,${i})">${esc(x.name)} · ${money(x.salePrice??x.price)}</button>`).join("")}</div></div>`:""}${p.components?.length?partMarkup(p):`<div class="swatches">${(p.colors||[]).map((x,i)=>`<button class="swatch ${i===color?"selected":""}" style="background:${esc(x.hex)}" title="${esc(x.name)}" aria-label="${esc(x.name)}" onclick="chooseColor('${esc(p.id)}',${i})"></button>`).join("")}</div>`}<div class="product-actions"><span class="selected-color">${p.components?.length?"":esc(c.name)}</span><button class="add-button" onclick="addToCart('${esc(p.id)}')">Додати +</button></div></div></article>`}).join("")||(activeFilter==="favorites"?"<p>Тут будуть ваші улюблені вироби. Натисніть сердечко на товарі, щоб зберегти його.</p>":"<p>У цій категорії поки немає товарів.</p>")}
function chooseColor(id,i){selected[id]=i;renderProducts()}
function addToCart(id){const p=products.find(x=>x.id===id);if(!p)return;const ci=selected[id]||0,c=p.colors?.[ci]||{name:"Стандартний"};const v=chosenSize(p);const line={id,variantId:v?.id||null,color:c.name,componentColors:picks(p),qty:1};const key=cartKey(p,line);const old=cart.find(x=>x.key===key);if(old){if(old.qty<99)old.qty++;}else cart.push({key,...line});saveCart();renderCart();openCart()}
function saveCart(){localStorage.setItem("plant3d-cart",JSON.stringify(cart))}
function renderCart(){$("checkout").disabled=!cart.length;$("cart-count").textContent=cart.reduce((a,x)=>a+x.qty,0);$("cart-items").innerHTML=cart.length?cart.map(x=>{const p=products.find(y=>y.id===x.id);return `<div class="cart-row"><div><strong>${esc(p?.name||x.id)}</strong><small>${cartSize(p,x)?esc(cartSize(p,x).name)+" · ":""}${esc(colorLabel(p,x))} · ${money(linePrice(p,x))}</small></div><div class="qty"><button type="button" aria-label="Зменшити кількість" onclick="changeQty('${esc(x.key)}',-1)">−</button>${x.qty}<button type="button" aria-label="Збільшити кількість" onclick="changeQty('${esc(x.key)}',1)">+</button></div></div>`}).join(""):'<p class="empty-cart">Поки що тут порожньо 🌱</p>';$("cart-total").textContent=money(cart.reduce((a,x)=>a+linePrice(products.find(p=>p.id===x.id),x)*x.qty,0))}
function changeQty(key,d){const x=cart.find(x=>x.key===key);if(!x)return;x.qty=Math.min(99,x.qty+d);if(x.qty<1)cart=cart.filter(y=>y.key!==key);saveCart();renderCart()}
function openCart(){$("cart-drawer").classList.add("show");$("overlay").classList.add("show")}
function closeCart(){$("cart-drawer").classList.remove("show");$("overlay").classList.remove("show")}
$("open-cart").onclick=openCart;$("close-cart").onclick=closeCart;$("overlay").onclick=closeCart;
document.querySelectorAll("[data-filter]").forEach(b=>b.addEventListener("click",()=>{activeFilter=b.dataset.filter;document.querySelectorAll(".filter").forEach(x=>x.classList.toggle("active",x.dataset.filter===activeFilter));renderProducts()}));

function updateDeliveryFields() {
  const usesUkrposhta = $("delivery-carrier").value === "ukrposhta";
  $("delivery-branch-field").hidden = usesUkrposhta;
  $("delivery-postcode-field").hidden = !usesUkrposhta;
  $("delivery-branch").disabled = usesUkrposhta;
  $("delivery-branch").required = !usesUkrposhta;
  $("delivery-postcode").disabled = !usesUkrposhta;
  $("delivery-postcode").required = usesUkrposhta;
}

$("delivery-carrier").onchange = updateDeliveryFields;
updateDeliveryFields();

function setOrderPending(pending) {
  $("submit-order").disabled = pending;
  $("close-modal").disabled = pending;
}

document.querySelectorAll(".payment-copy").forEach(button=>button.addEventListener("click",async()=>{const value=$(button.dataset.copy).textContent.trim();try{await navigator.clipboard.writeText(value);$("payment-copy-status").textContent="Скопійовано.";}catch{$("payment-copy-status").textContent="Не вдалося скопіювати автоматично. Виділіть і скопіюйте реквізити вручну.";}}));
function showOrderConfirmation(total, phone) {
  $("payment-copy-status").textContent="";
  const confirmation = $("order-confirmation");
  const { recipient, account, accountLabel } = confirmation.dataset;
  const hasPaymentDetails = Boolean(recipient.trim() && account.trim());
  $("order-total").textContent = money(total);
  $("payment-details").hidden = !hasPaymentDetails;
  if (hasPaymentDetails) {
    $("payment-recipient").textContent = recipient;
    $("payment-account-label").textContent = accountLabel;
    $("payment-account").textContent = account;
  }
  $("order-followup").textContent = hasPaymentDetails
    ? "Якщо ви ще не оплатили замовлення, додатково зв’яжемося з вами у Viber або Telegram за вказаним номером."
    : "Надішлемо реквізити на номер " + phone + ".";
  $("checkout-form").hidden = true;
  confirmation.hidden = false;
  $("confirmation-title").focus();
}

$("checkout").onclick = () => {
  if (!cart.length) return;
  closeCart();
  $("form-note").textContent = "";
  $("order-confirmation").hidden = true;
  $("checkout-form").hidden = false;
  $("checkout-modal").classList.add("show");
  $("checkout-form").elements.name.focus();
};

$("close-modal").onclick = () => {
  $("checkout-modal").classList.remove("show");
  $("open-cart").focus();
};

$("close-confirmation").onclick = $("close-modal").onclick;
$("continue-shopping").onclick = () => {
  $("checkout-modal").classList.remove("show");
  location.hash = "catalog";
  $("catalog").scrollIntoView();
};

async function sendOrder(order) {
  const response = await fetch("/api/order", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(order)
  });
  if (!response.ok || (await response.json()).ok !== true) {
    throw new Error("Order was not accepted");
  }
}

$("checkout-form").onsubmit = async event => {
  event.preventDefault();
  if (!cart.length || $("submit-order").disabled) return;
  const form = event.currentTarget;
  const { carrier, city, branch, postcode, ...data } = Object.fromEntries(new FormData(form));
  const delivery = carrier === "ukrposhta"
    ? `Укрпошта, ${city.trim()}, індекс ${postcode.trim()}`
    : `Нова пошта, ${city.trim()}, відділення або поштомат № ${branch.trim()}`;
  const items = cart.map(line => {
    const product = products.find(product => product.id === line.id);
    return { id: line.id, variantId:line.variantId||null, name: product?.name || line.id, color: line.color, componentColors:line.componentColors, qty: line.qty, price: linePrice(product,line) };
  });
  const total = items.reduce((sum, line) => sum + line.price * line.qty, 0);
  setOrderPending(true);
  $("form-note").textContent = "Надсилаємо замовлення…";
  try {
    await sendOrder({ ...data, delivery, items, total });
    cart = [];
    saveCart();
    renderCart();
    form.reset();
    updateDeliveryFields();
    showOrderConfirmation(total, data.phone);
  } catch {
    $("form-note").textContent = "Не вдалося надіслати замовлення. Спробуйте ще раз.";
  } finally {
    setOrderPending(false);
  }
};

const photoDialog=document.getElementById("photo-dialog");
photoDialog.addEventListener("click",e=>{if(e.target===photoDialog)closePhoto()});
photoDialog.addEventListener("keydown",e=>{if(e.key==="ArrowLeft"){e.preventDefault();moveLightbox(-1)}if(e.key==="ArrowRight"){e.preventDefault();moveLightbox(1)}});
init();
