export const json=(v,status=200)=>Response.json(v,{status,headers:{"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
export async function authorized(request,env){
 if(!env.ADMIN_PASSWORD || env.ADMIN_PASSWORD.length<16)return false;
 const a=request.headers.get("Authorization")||"";
 if(!a.startsWith("Bearer "))return false;
 const enc=new TextEncoder(), hash=async s=>new Uint8Array(await crypto.subtle.digest("SHA-256",enc.encode(s)));
 const x=await hash(a.slice(7)),y=await hash(env.ADMIN_PASSWORD);let diff=0;for(let i=0;i<x.length;i++)diff|=x[i]^y[i];return diff===0;
}
const greenColor=c=>c&&typeof c.name==="string"&&c.name.trim().toLowerCase()==="оливковий"?{...c,name:"Темно-зелений",hex:"#245A1F"}:c;
export const seed=[{"id":"opora-azhurna-gilka","name":"Опора «Ажурна гілка»","category":"Опори","price":290,"description":"Декоративна опора з витонченим рослинним силуетом. Допомагає підтримувати пагони й водночас прикрашає рослину.","colors":[{"name":"Молочний","hex":"#eee9dc"},{"name":"Темно-зелений","hex":"#245A1F"},{"name":"Теракотовий","hex":"#b76f4e"}],"image":"","available":true},{"id":"kashpo-duet","name":"Кашпо «Дует»","category":"Кашпо","price":490,"description":"Лаконічне кашпо з поєднанням двох фактур. Стриманий акцент для домашньої оранжереї.","colors":[{"name":"Пісочний","hex":"#d8c9a9"},{"name":"Шавлієвий","hex":"#89927a"},{"name":"Графітовий","hex":"#55544e"}],"image":"","available":true}];
export async function init(db){
 await db.batch([db.prepare("CREATE TABLE IF NOT EXISTS products (id TEXT PRIMARY KEY, data TEXT NOT NULL)"),db.prepare("CREATE TABLE IF NOT EXISTS catalog_meta (id INTEGER PRIMARY KEY)"),...seed.map(p=>db.prepare("INSERT OR IGNORE INTO products (id,data) SELECT ?,? WHERE NOT EXISTS (SELECT 1 FROM catalog_meta WHERE id=1)").bind(p.id,JSON.stringify(p))),db.prepare("INSERT OR IGNORE INTO catalog_meta VALUES (1)")]);
}
export async function items(db){const r=await db.prepare("SELECT data FROM products ORDER BY CASE WHEN json_type(data,\'$.sortOrder\')=\'integer\' THEN 0 ELSE 1 END, json_extract(data,\'$.sortOrder\'), rowid").all();return r.results.map(x=>{const p=JSON.parse(x.data);return {...p,colors:Array.isArray(p.colors)?p.colors.map(greenColor):[],components:(p.components||[]).map(c=>({...c,colors:c.colors.map(greenColor)}))}});}
export function clean(p){
 const str=(x,n)=>typeof x==="string"?x.trim().slice(0,n):"";
 if(!/^[a-zA-Z0-9_-]{1,80}$/.test(p.id)||!str(p.name,120)||!["Кашпо","Опори"].includes(p.category)||!Number.isFinite(p.price)||p.price<0||p.price>1000000)throw Error("Некоректні дані товару");
 const images=(Array.isArray(p.images)?p.images:[]).filter(x=>typeof x==="string"&&/^\/api\/images\/[a-f0-9-]+\.webp$/.test(x)).slice(0,8);
 const colors=(Array.isArray(p.colors)?p.colors:[]).slice(0,16).filter(c=>c&&/^#[0-9a-f]{6}$/i.test(c.hex)&&str(c.name,60)).map(c=>greenColor({name:str(c.name,60),hex:c.hex}));
 const salePrice=p.salePrice==null||p.salePrice===""?null:Number(p.salePrice);
 if(salePrice!==null&&(!Number.isFinite(salePrice)||salePrice<0||salePrice>=p.price))throw Error("Акційна ціна має бути меншою за звичайну");
 const crops={};
 for(const url of images){const v=p.crops?.[url];if(!v||typeof v!=="object")continue;const bound=(n,min,max,fallback)=>typeof n==="number"&&Number.isFinite(n)?Math.max(min,Math.min(max,n)):fallback;crops[url]={mode:v.mode==="cover"?"cover":"contain",zoom:bound(v.zoom,1,3,1),x:bound(v.x,0,100,50),y:bound(v.y,0,100,50)};}
 const variants=Array.isArray(p.variants)?p.variants:[];
 if(variants.length>12)throw Error("Некоректні дані товару");
 const ids=new Set(),names=new Set();
 const sizes=variants.map(v=>{
 const name=str(v.name,80),id=v.id,price=v.price,salePrice=v.salePrice==null?null:v.salePrice;
 if(!name||!/^[-a-zA-Z0-9_]{1,80}$/.test(id)||ids.has(id)||names.has(name.toLowerCase())||!Number.isFinite(price)||price<0||price>1000000|| (salePrice!==null&&(!Number.isFinite(salePrice)||salePrice<0||salePrice>=price)))throw Error("Некоректні дані товару");
 ids.add(id);names.add(name.toLowerCase());return {id,name,price,salePrice};
 });
 const raw=p.components??[];if(!Array.isArray(raw)||raw.length>12)throw Error("Некоректні компоненти");
 const componentIds=new Set(),componentNames=new Set();
 const components=raw.map(c=>{const id=c.id,name=str(c.name,80);if(!/^[a-zA-Z0-9_-]{1,80}$/.test(id)||!name||componentIds.has(id)||componentNames.has(name.toLowerCase())||!Array.isArray(c.colors)||!c.colors.length||c.colors.length>32)throw Error("Некоректні компоненти");componentIds.add(id);componentNames.add(name.toLowerCase());const names=new Set();const colors=c.colors.map(x=>{if(!x||!str(x.name,60)||!/^#[0-9a-f]{6}$/i.test(x.hex))throw Error("Некоректні компоненти");const color=greenColor({name:str(x.name,60),hex:x.hex});if(names.has(color.name))throw Error("Некоректні компоненти");names.add(color.name);return color});return {id,name,colors}});
 return {components,variants:sizes,crops,id:p.id,name:str(p.name,120),category:p.category,price:p.price,salePrice,description:str(p.description,2000),colors,images,image:images[0]||"",available:p.available!==false};
}