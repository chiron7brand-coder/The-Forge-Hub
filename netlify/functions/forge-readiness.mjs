export default async function(req){
 if(req.method!=="GET")return new Response(null,{status:405});
 const e=k=>Netlify.env.get(k);
 const probe=async(url,headers)=>{try{const r=await fetch(url,{headers,signal:AbortSignal.timeout(8000)});return r.ok}catch{return false}};
 const s=e("SQUARE_SANDBOX_ACCESS_TOKEN"),d=e("FORGE_SUPABASE_SERVICE_KEY"),u=e("FORGE_SUPABASE_URL"),m=e("FORGE_RESEND_API_KEY");
 const [square,database]=await Promise.all([s?probe("https://connect.squareupsandbox.com/v2/locations",{Authorization:"Bearer "+s}):false,d&&u?probe(u+"/rest/v1/forge_orders?select=id&limit=0",{apikey:d,Authorization:"Bearer "+d}):false]);
 return Response.json({squareSandbox:square,database,resendConfigured:!!m,livePaymentsLocked:e("FORGE_LIVE_APPROVED")!=="yes",environment:e("SQUARE_ENVIRONMENT")==="sandbox"?"sandbox":"other"},{headers:{"Cache-Control":"no-store"}});
}
export const config={rateLimit:{windowLimit:5,windowSize:60,aggregateBy:"ip",action:"rate_limit"}};