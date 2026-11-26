const products = {
 front:{name:"Two front windows",price:4999,tint:true},
 sedan:{name:"Full sedan tint",price:19900,tint:true},
 suv:{name:"Full-size / SUV tint",price:24900,tint:true},
 strip:{name:"Windshield sun strip",price:1900},
 regular:{name:"Regular oil change",price:4995},
 synthetic:{name:"Full synthetic oil change",price:5995}
};
export default async function(req) {
 const reply=(body,status=200)=>Response.json(body,{status,headers:{"Cache-Control":"no-store"}});
 if(req.method!=="POST") return reply({error:"Method not allowed"},405);
 const now=Date.now(); if(now<Date.parse("2026-11-27T09:00:00-06:00")||now>=Date.parse("2026-11-27T17:00:00-06:00"))return reply({error:"Forged Friday checkout is open November 27, 9 AM–5 PM CST only"},403);
 // Sandbox only until location, taxes, payment verification and redemption are tested.
 if(Netlify.env.get("SQUARE_ENVIRONMENT")!=="sandbox") return reply({error:"Checkout is not enabled"},503);
 const token=Netlify.env.get("SQUARE_SANDBOX_ACCESS_TOKEN");
 if(!token) return reply({error:"Sandbox credentials not configured"},503);
 try {
 const {items,key}=await req.json();
 if(!Array.isArray(items)||!items.length||items.length>6||typeof key!=="string"||!/^[a-f0-9-]{36}$/.test(key))return reply({error:"Invalid cart"},400);
 const headers={"Authorization":"Bearer "+token,"Content-Type":"application/json"};
 const base="https://connect.squareupsandbox.com/v2";
 const loc=await fetch(base+"/locations",{headers});
 const data=await loc.json();
 const active=(data.locations||[]).filter(x=>x.status==="ACTIVE"&&x.currency==="USD");
 const location=active.find(x=>x.id===Netlify.env.get("SQUARE_SANDBOX_LOCATION_ID"))||(active.length===1?active[0]:null);
 if(!loc.ok||!location)return reply({error:"Sandbox location needs configuration"},503);
 const seen=new Set();const line_items=[];
 for(const item of items){
 if(!Object.hasOwn(products,item.id)||seen.has(item.id)||!Number.isInteger(item.qty)||item.qty<1||item.qty>5)return reply({error:"Invalid item"},400);
 seen.add(item.id);const p=products[item.id];
 if(p.tint&&!["5%","20%","35%","Choose later"].includes(item.shade))return reply({error:"Invalid tint selection"},400);
 line_items.push({name:p.name+(p.tint?" - "+item.shade+" (includes free sun strip)":""),quantity:String(item.qty),base_price_money:{amount:p.price,currency:"USD"}});
 }
 const res=await fetch(base+"/online-checkout/payment-links",{method:"POST",headers,body:JSON.stringify({idempotency_key:key,order:{location_id:location.id,line_items},checkout_options:{redirect_url:new URL("/confirmation.html",req.url).href}})});
 const out=await res.json();
 if(!res.ok||!out.payment_link?.url)return reply({error:"Square sandbox checkout unavailable"},502);
 return reply({url:out.payment_link.url});
 }catch{return reply({error:"Checkout could not be created"},500)}
}
