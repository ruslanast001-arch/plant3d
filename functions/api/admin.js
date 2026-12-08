import {json,authorized,init,items,clean} from "../_catalog.js";
export async function onRequest({request,env}){
 const missing=[];
 if(!env.DB||typeof env.DB.prepare!=="function")missing.push("DB: відсутнє підключення D1");
 if(!env.IMAGES||typeof env.IMAGES.put!=="function")missing.push("IMAGES: відсутнє підключення R2");
 if(typeof env.ADMIN_PASSWORD!=="string"||!env.ADMIN_PASSWORD)missing.push("ADMIN_PASSWORD: секрет відсутній");
 else if(env.ADMIN_PASSWORD.length<16)missing.push("ADMIN_PASSWORD: збережений секрет коротший за 16 символів");
 if(missing.length)return json({error:missing.join("; ")},503);
 if(!await authorized(request,env))return json({error:"Невірний пароль"},401);
 try{
 if(request.method==="GET"){await init(env.DB);return json({items:await items(env.DB)});}
 if(request.method!=="POST")return json({error:"Method not allowed"},405);
 if(request.headers.get("Content-Type")?.startsWith("multipart/form-data")){
 if(Number(request.headers.get("Content-Length")||0)>2500000)return json({error:"Фото завелике"},413);
 const f=(await request.formData()).get("photo");if(!(f instanceof File)||f.size>2000000||f.size<12||f.type!=="image/webp")return json({error:"Потрібне фото WebP до 2 МБ"},400);
 const b=new Uint8Array(await f.arrayBuffer());if(String.fromCharCode(...b.slice(0,4))!=="RIFF"||String.fromCharCode(...b.slice(8,12))!=="WEBP")return json({error:"Некоректний формат"},400);
 const key=crypto.randomUUID()+".webp";await env.IMAGES.put(key,b,{httpMetadata:{contentType:"image/webp"}});return json({url:"/api/images/"+key});
 }
 const d=await request.json();await init(env.DB);
 if(d.action==="save"){const p=clean(d.product);await env.DB.prepare("INSERT INTO products(id,data) VALUES (?,?) ON CONFLICT(id) DO UPDATE SET data=CASE WHEN json_type(products.data,\'$.sortOrder\')=\'integer\' THEN json_set(excluded.data,\'$.sortOrder\',json_extract(products.data,\'$.sortOrder\')) ELSE excluded.data END").bind(p.id,JSON.stringify(p)).run();return json({ok:true});}
 if(d.action==="reorder"){const existing=await items(env.DB);const ids=d.ids;if(!Array.isArray(ids)||ids.length!==existing.length||new Set(ids).size!==ids.length||!existing.every(p=>ids.includes(p.id)))return json({error:"Список товарів змінився. Онови сторінку."},409);if(ids.length)await env.DB.batch(ids.map((id,i)=>env.DB.prepare("UPDATE products SET data=json_set(data,'$.sortOrder',?) WHERE id=?").bind(i,id)));return json({ok:true});}
 if(d.action==="delete"&&typeof d.id==="string"){await env.DB.prepare("DELETE FROM products WHERE id=?").bind(d.id).run();return json({ok:true});}
 return json({error:"Невідома дія"},400);
 }catch(e){return json({error:"Не вдалося виконати операцію: "+(e.message==="Некоректні компоненти"||e.message==="Некоректні дані товару"||e.message==="Акційна ціна має бути меншою за звичайну"?e.message:"перевірте налаштування")},400);}
}