const products = {
 front:{name:"Two front windows",price:4999,tint:true},
 sedan:{name:"Full sedan tint",price:19900,tint:true},
 suv:{name:"Full-size / SUV tint",price:24900,tint:true},
 strip:{name:"Windshield sun strip",price:1900},
 mommin:{name:"Mommin’ Ain’t Easy Interior Clean",price:9900},
 baby:{name:"Baby G Interior Clean",price:3999},
 reset:{name:"Full Ride Reset — oil change up to 6 quarts, signature interior clean, winter inspection and vehicle health report",price:17500},
 fleet:{name:"Family Fleet Bundle"}
};
export default async function(req) {
 const reply=(body,status=200)=>Response.json(body,{status,headers:{"Cache-Control":"no-store"}});
 if(req.method!=="POST") return reply({error:"Method not allowed"},405);
 const now=Date.now(); if(now<Date.parse("2026-11-27T09:00:00-06:00")||now>=Date.parse("2026-11-27T17:00:00-06:00"))return reply({error:"Forged Friday checkout is open November 27, 9 AM–5 PM CST only"},403);
 const mode=Netlify.env.get("SQUARE_ENVIRONMENT");
 if(mode!=="production"||Netlify.env.get("FORGE_LIVE_APPROVED")!=="yes") return reply({error:"Online payment is not enabled. Call or text 815.616.9909 to purchase."},503);
 const token=Netlify.env.get("SQUARE_ACCESS_TOKEN");
 if(!token) return reply({error:"Online payment is temporarily unavailable. Call or text 815.616.9909."},503);
 try {
 const {items,key}=await req.json();
 if(!Array.isArray(items)||!items.length||items.length>9||typeof key!=="string"||!/^[a-f0-9-]{36}$/.test(key))return reply({error:"Invalid cart"},400);
 const headers={"Authorization":"Bearer "+token,"Content-Type":"application/json"};
 const base="https://connect.squareup.com/v2";
 const loc=await fetch(base+"/locations",{headers});
 const data=await loc.json();
 const active=(data.locations||[]).filter(x=>x.status==="ACTIVE"&&x.currency==="USD");
 const location=active.find(x=>x.id===Netlify.env.get("SQUARE_LOCATION_ID"))||(!Netlify.env.get("SQUARE_LOCATION_ID")&&active.length===1?active[0]:null);
 if(!loc.ok||!location)return reply({error:"Online payment location unavailable. Call or text 815.616.9909."},503);
 const seen=new Set();const line_items=[];
 for(const item of items){
 if(!item||!Object.hasOwn(products,item.id)||seen.has(item.id)||!Number.isInteger(item.qty)||item.qty<1||item.qty>20)return reply({error:"Invalid item"},400);
 seen.add(item.id);const p=products[item.id];
 if(item.id==="fleet"){
 const {regular,synthetic}=item;
 if(!Number.isInteger(regular)||!Number.isInteger(synthetic)||regular<0||synthetic<0||regular+synthetic<2||regular+synthetic>20||item.qty!==1)return reply({error:"Choose at least two household vehicles"},400);
 const amount=regular*4995+synthetic*5995-Math.floor((regular+synthetic)/2)*2000;
 line_items.push({name:"Family Fleet — "+regular+" regular / "+synthetic+" synthetic; winter inspection and vehicle health report for each vehicle",quantity:"1",base_price_money:{amount,currency:"USD"}});continue;
 }
 if(item.qty>5)return reply({error:"Invalid quantity"},400);
 if(p.tint&&!["5%","20%","35%","Choose later"].includes(item.shade))return reply({error:"Invalid tint selection"},400);
 line_items.push({name:p.name+(p.tint?" - "+item.shade+" (includes free sun strip)":""),quantity:String(item.qty),base_price_money:{amount:p.price,currency:"USD"}});
 }
 const res=await fetch(base+"/online-checkout/payment-links",{method:"POST",headers,body:JSON.stringify({idempotency_key:key,order:{location_id:location.id,line_items},checkout_options:{redirect_url:"https://incandescent-torrone-e2b5ec.netlify.app/confirmation.html"}})});
 const out=await res.json();
 if(!res.ok||!out.payment_link?.url)return reply({error:"Square checkout unavailable. Call or text 815.616.9909."},502);
 return reply({url:out.payment_link.url});
 }catch{return reply({error:"Checkout could not be created"},500)}
}
