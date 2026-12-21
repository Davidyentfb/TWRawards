// TWR Awards shared backend — Cloudflare Worker + KV (free tier)
// Public: read state, nominate, vote. Admin: exact IG handle + shared PIN (secret).
const ADMINS = ['chucktallstar','courtney._michelle._','redbone_beauty143','goddesslynn_','lannie_love00','melanie_weitz','nilescambridge','ocshotit','choppskeeno','smurfydagrxxt','thewaitingroomqrew','officialtrustfundbaby'];
const CLOSE = Date.parse('2026-12-27T23:59:59-05:00');
const KEY = 'state:v1';
const SUPERS=[{id:'s1',name:'Best Laugh',by:'TWR',group:'superlatives'},{id:'s2',name:'Most Likely to Keep the Room Lit',by:'TWR',group:'superlatives'},{id:'s3',name:'Most Likely to Go Viral',by:'TWR',group:'superlatives'},{id:'s4',name:'Best Vibe',by:'TWR',group:'superlatives'}];
const seed = () => ({categories:[
 {id:'c1',name:'Best Moderator',by:'TWR',group:'main'},{id:'c2',name:'Best Speaker',by:'TWR',group:'main'},
 {id:'c3',name:'Best Room',by:'TWR',group:'main'},{id:'c4',name:'Rising Voice',by:'TWR',group:'main'},...SUPERS],candidates:[],votes:[],superSeeded:true});
const grp=c=>c&&c.group==='superlatives'?'superlatives':'main';
function migrate(d){d.categories.forEach(c=>{if(!c.group)c.group='main';});
 if(!d.superSeeded){SUPERS.forEach(sc=>{if(!d.categories.some(c=>c.id===sc.id||(grp(c)==='superlatives'&&String(c.name).toLowerCase()===sc.name.toLowerCase())))d.categories.push({...sc});});d.superSeeded=true;}
 return d;}
const cors = {'Access-Control-Allow-Origin':'*','Access-Control-Allow-Methods':'GET,POST,OPTIONS','Access-Control-Allow-Headers':'Content-Type'};
const json = (o,s=200)=>new Response(JSON.stringify(o),{status:s,headers:{...cors,'Content-Type':'application/json','Cache-Control':'no-store'}});
const clean=(v,n=200)=>String(v||'').trim().slice(0,n);
const normIg=v=>clean(v,120).toLowerCase().replace(/^@/,'').replace(/^https?:\/\/(www\.)?instagram\.com\//,'').replace(/\/$/,'');
const isAdmin=(env,b)=>ADMINS.includes(normIg(b.ig)) && !!env.ADMIN_PIN && clean(b.pin,64)===env.ADMIN_PIN;
async function load(env){let raw=await env.TWR.get(KEY);if(!raw){let s=seed();await env.TWR.put(KEY,JSON.stringify(s));return s;}
 try{let d=JSON.parse(raw);if(Array.isArray(d.categories)&&Array.isArray(d.candidates)&&Array.isArray(d.votes)){let before=JSON.stringify(d);migrate(d);if(JSON.stringify(d)!==before)await env.TWR.put(KEY,JSON.stringify(d));return d;}}catch(_){} return seed();}
const save=(env,db)=>env.TWR.put(KEY,JSON.stringify(db));
export default {async fetch(req,env){
 const url=new URL(req.url);
 if(req.method==='OPTIONS')return new Response(null,{headers:cors});
 if(url.pathname==='/health')return json({ok:true,service:'twr-awards',shared:true});
 if(req.method==='GET'&&url.pathname==='/state')return json({ok:true,db:await load(env)});
 if(req.method!=='POST')return json({ok:false,error:'not found'},404);
 let b;try{b=await req.json();}catch(_){return json({ok:false,error:'bad json'},400);}
 if(JSON.stringify(b).length>200000)return json({ok:false,error:'too large'},413);
 let db=await load(env);
 const done=async(msg)=>{await save(env,db);return json({ok:true,msg,db});};
 if(url.pathname==='/admin/verify'){if(!ADMINS.includes(normIg(b.ig)))return json({ok:false,error:'That IG handle is not on the admin list. Admin is by Instagram name, not Clubhouse name.'},403);return isAdmin(env,b)?json({ok:true,ig:normIg(b.ig)}):json({ok:false,error:'Wrong PIN — use the shared admin PIN from Chief.'},403);}
 if(url.pathname.startsWith('/admin/')&&!isAdmin(env,b))return json({ok:false,error:'admin only'},403);
 if(url.pathname==='/admin/category'){let n=clean(b.name,120);if(!n)return json({ok:false,error:'Enter a category.'},400);
  let g=b.group==='superlatives'?'superlatives':'main';
  if(db.categories.some(c=>grp(c)===g&&String(c.name).toLowerCase()===n.toLowerCase()))return json({ok:false,error:'Category already exists in that section.'},409);
  db.categories.push({id:crypto.randomUUID(),name:n,by:'@'+normIg(b.ig),group:g});return done((g==='superlatives'?'Superlative':'Category')+' added — shared with all admins.');}
 if(url.pathname==='/admin/remove-category'){db.categories=db.categories.filter(c=>c.id!==b.id);
  db.candidates=db.candidates.filter(x=>x.cat!==b.id);db.votes=db.votes.filter(v=>v.cat!==b.id);return done('Category removed.');}
 if(url.pathname==='/admin/remove-candidate'){db.candidates=db.candidates.filter(x=>x.id!==b.id);
  db.votes=db.votes.filter(v=>v.candidate!==b.id);return done('Nominee removed.');}
 if(url.pathname==='/admin/import'){let d=b.db;if(!d||!Array.isArray(d.categories)||!Array.isArray(d.candidates)||!Array.isArray(d.votes))return json({ok:false,error:'bad import'},400);
  db=migrate(d);return done('Imported to shared ballot.');}
 if(url.pathname==='/nominate'){let n=clean(b.name,120),cl=clean(b.club,200);
  if(!n||!cl)return json({ok:false,error:'Candidate name + Clubhouse name/link required.'},400);
  if(!db.categories.some(c=>c.id===b.cat))return json({ok:false,error:'Pick a category first — admins add categories.'},400);
  if(db.candidates.some(x=>x.cat===b.cat&&(x.name.toLowerCase()===n.toLowerCase()||x.club.toLowerCase()===cl.toLowerCase())))
   return json({ok:false,error:'Already nominated in this category.'},409);
  let link=/^https?:\/\//i.test(cl)?cl:'https://www.clubhouse.com/@'+cl.replace(/^@/,'').replace(/\s+/g,'');
  db.candidates.push({id:crypto.randomUUID(),cat:b.cat,name:n,club:cl,link,by:clean(b.by,120),why:clean(b.why,500)});
  return done('Nomination submitted — shared with all admins!');}
 if(url.pathname==='/vote'){let v=clean(b.voter,120);if(!v)return json({ok:false,error:'Enter your Clubhouse name first.'},400);
  if(Date.now()>CLOSE)return json({ok:false,error:'Voting closed Dec 27, 2026 at 11:59 PM ET.'},403);
  if(!db.candidates.some(x=>x.id===b.candidate&&x.cat===b.cat))return json({ok:false,error:'Nominee not found.'},404);
  let prior=db.votes.find(x=>x.voter.toLowerCase()===v.toLowerCase()&&x.cat===b.cat);
  if(prior&&prior.candidate===b.candidate)return json({ok:false,error:'That is already your pick.'},409);
  if(prior){prior.candidate=b.candidate;prior.at=new Date().toISOString();return done('Vote moved — one vote per category.');}
  db.votes.push({voter:v,candidate:b.candidate,cat:b.cat,at:new Date().toISOString()});return done('Vote counted!');}
 return json({ok:false,error:'not found'},404);
}};
