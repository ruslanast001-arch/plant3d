import {json,items,seed} from "../_catalog.js";
export async function onRequestPost({request,env}){
 try{
 if(!env.TELEGRAM_BOT_TOKEN||!env.TELEGRAM_CHAT_ID)return json({error:"Telegram is not configured"},503);
 if(Number(request.headers.get("Content-Length")||0)>20000)return json({error:"Request too large"},413);
 const order=await request.json();
 const valid=(s,n)=>typeof s==="string"&&s.trim().length>0&&s.length<=n;
 if(!valid(order.name,120)||!valid(order.surname,120)||!valid(order.phone,40)||!valid(order.delivery,250)||!Array.isArray(order.items)||!order.items.length||order.items.length>30|| (order.comment!=null&&(typeof order.comment!=="string"||order.comment.length>500)))return json({error:"Invalid order"},400);
 let catalog;try{catalog=await items(env.DB)}catch(e){if(!String(e).includes("no such table"))throw e;catalog=seed}
 const lines=[];let total=0;
 for(const line of order.items){const p=catalog.find(x=>x.id===line.id&&x.available!==false);if(!p||!Number.isInteger(line.qty)||line.qty<1||line.qty>99)return json({error:"Invalid product"},400);const parts=p.components||[];let colorText;if(parts.length){const picks=line.componentColors;if(!Array.isArray(picks)||picks.length!==parts.length)return json({error:"Invalid colors"},400);const labels=[];for(const part of parts){const matches=picks.filter(x=>x?.id===part.id);if(matches.length!==1||!part.colors.some(c=>c.name===matches[0].color))return json({error:"Invalid colors"},400);labels.push(part.name+": "+matches[0].color)}colorText=labels.join(" / ")}else{if(!valid(line.color,60)||!(p.colors?.length?p.colors.some(c=>c.name===line.color):line.color==="Стандартний"))return json({error:"Invalid color"},400);colorText=line.color}const variants=p.variants||[];const v=variants.find(x=>x.id===line.variantId);if(variants.length&&!v||!variants.length&&line.variantId)return json({error:"Invalid size"},400);const price=v?(v.salePrice??v.price):(p.salePrice??p.price);total+=Math.round(price*100)*line.qty;lines.push("• "+p.name+(v?" / Розмір: "+v.name:"")+" / "+colorText+" × "+line.qty+" — "+(Math.round(price*100)*line.qty/100)+" ₴")}
 if(Math.round(Number(order.total)*100)!==total)return json({error:"Price changed"},409);
 const message="🌿 НОВЕ ЗАМОВЛЕННЯ PLANT 3D\n\nІм’я: "+order.name.trim()+"\nПрізвище: "+order.surname.trim()+"\nТелефон: "+order.phone+"\nДоставка: "+order.delivery+"\n\n"+lines.join("\n")+"\n\nРазом: "+total/100+" ₴\nКоментар: "+(order.comment||"—");
 if(message.length>4096)return json({error:"Order too long"},400);
 const response=await fetch("https://api.telegram.org/bot"+env.TELEGRAM_BOT_TOKEN+"/sendMessage",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({chat_id:env.TELEGRAM_CHAT_ID,text:message})});
 if(!response.ok||!(await response.json()).ok)return json({error:"Could not send order"},502);
 return json({ok:true});
 }catch(e){return json({error:"Could not send order"},500)}
}