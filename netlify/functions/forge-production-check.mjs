import {randomUUID} from "node:crypto";
export default async function(req){
 const reply=(o,s=200)=>Response.json(o,{status:s,headers:{"Cache-Control":"no-store"}});
 if(req.method!=="GET")return reply({error:"Method not allowed"},405);
 const e=k=>Netlify.env.get(k);
 const token=e("SQUARE_ACCESS_TOKEN");
 if(!token||e("SQUARE_ENVIRONMENT")!=="production"||e("FORGE_LIVE_APPROVED")!=="yes")return reply({productionConfigured:false},503);
 try{
 const headers={Authorization:"Bearer "+token,"Content-Type":"application/json"};
 const base="https://connect.squareup.com/v2";
 const a=await fetch(base+"/locations",{headers,signal:AbortSignal.timeout(8000)});
 const j=await a.json();const active=(j.locations||[]).filter(x=>x.status==="ACTIVE"&&x.currency==="USD");
 const id=e("SQUARE_LOCATION_ID");const location=id?active.find(x=>x.id===id):active.length===1?active[0]:null;
 return reply({productionCredentialsValid:a.ok,checkoutLocationReady:!!location,activeUSDLocations:active.length,livePaymentsEnabled:true,cardCharged:false,paymentPageCreated:false});
 }catch{return reply({error:"Unable to reach Square"},502)}
}
export const config={rateLimit:{windowLimit:5,windowSize:60,aggregateBy:"ip",action:"rate_limit"}};