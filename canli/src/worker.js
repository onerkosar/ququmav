// Ququmav canlı oyun sunucusu: her oda (ve eşleşme sırası) bir Durable Object; veriler sadece bellekte durur.
// Firebase RTDB'nin oyunda kullanılan alt kümesi: get/put/patch/del, akış (put/patch olayları), bağlantı kopunca sil, {".sv":"timestamp"}.
const OK_PATH=/^\/(q(\/[A-Za-z0-9_~-]{1,64}(\/[A-Za-z0-9_]{1,16})?)?|r\/[A-Z2-9]{4,6}(\/[A-Za-z0-9_~\/-]{0,120})?)$/;
function part(p){const m=/^\/(q|r\/[A-Z2-9]{4,6})(\/|$)/.exec(p);return m?m[1].replace('/','_'):null;}
const cors={'access-control-allow-origin':'*','access-control-allow-methods':'POST,GET,OPTIONS','access-control-allow-headers':'content-type'};
export default{async fetch(req,env){const u=new URL(req.url);
 if(req.method==='OPTIONS')return new Response(null,{headers:cors});
 if(u.pathname==='/ping')return new Response('ok',{headers:cors});
 const p=u.searchParams.get('p')||'';const k=part(p);if(!k)return new Response('bad path',{status:400,headers:cors});
 const stub=env.ROOM.get(env.ROOM.idFromName(k));return stub.fetch(req);}};
function segs(p){return String(p||'/').split('/').filter(Boolean);}
function sv(v,now){if(v&&typeof v==='object'){if(v['.sv']==='timestamp')return now;const o=Array.isArray(v)?[]:{};for(const k in v){const x=sv(v[k],now);if(x!==null&&x!==undefined)o[k]=x;}return Object.keys(o).length?o:null;}return v;}
export class Room{
 constructor(state,env){this.state=state;this.tree={};this.socks=new Set();}
 get(p){let c=this.tree;for(const s of segs(p)){if(!c||typeof c!=='object')return null;c=c[s];}return c===undefined?null:c;}
 set(p,v){const S=segs(p);if(!S.length){this.tree=(v&&typeof v==='object')?v:{};return;}let c=this.tree,stack=[];for(let i=0;i<S.length-1;i++){if(!c[S[i]]||typeof c[S[i]]!=='object')c[S[i]]={};stack.push([c,S[i]]);c=c[S[i]];}
  const k=S[S.length-1];if(v===null||v===undefined)delete c[k];else c[k]=v;
  for(let i=stack.length-1;i>=0;i--){const [o,kk]=stack[i];if(o[kk]&&typeof o[kk]==='object'&&!Object.keys(o[kk]).length)delete o[kk];}}
 cast(m){const s=JSON.stringify(m);for(const ws of this.socks){try{ws.send(s);}catch(_){}}}
 op(o,ws){const now=Date.now(),p=String(o.p||'/');if(!OK_PATH.test(p))return{ok:false,st:400};
  const rel=p;// tam yol tutulur (ağaç kök = /)
  if(o.op==='get')return{ok:true,j:this.get(rel)};
  if(JSON.stringify(o.d||null).length>16000)return{ok:false,st:413};
  if(o.op==='put'||o.op==='del'){let v=o.op==='del'?null:sv(o.d,now);
   // kurallar: sıradaki talep (q/u/r) bir kez yazılır; oda sahibi (a/u) değişmez
   if(/^\/q\/[^\/]+\/r$/.test(rel)&&v!=null&&this.get(rel)!=null)return{ok:false,st:401};
   const ma=/^\/r\/[^\/]+$/.exec(rel);if(ma&&v&&this.get(rel+'/a/u')&&v.a&&v.a.u&&v.a.u!==this.get(rel+'/a/u'))return{ok:false,st:401};
   this.set(rel,v);this.cast({ev:'put',p:rel,d:v});return{ok:true,j:v};}
  if(o.op==='patch'){const d=o.d||{};const out={};for(const k in d){const v=sv(d[k],now);const q=rel.replace(/\/$/,'')+'/'+k;if(!OK_PATH.test(q))continue;this.set(q,v);out[k]=v===undefined?null:v;}this.cast({ev:'patch',p:rel,d:out});return{ok:true,j:out};}
  return{ok:false,st:400};}
 async fetch(req){const u=new URL(req.url);
  if(req.headers.get('Upgrade')==='websocket'){if(this.socks.size>=64)return new Response('full',{status:429});const pair=new WebSocketPair(),ws=pair[1];ws.accept();ws._odc=[];this.socks.add(ws);
   ws.addEventListener('message',e=>this.msg(ws,e.data));ws.addEventListener('close',()=>this.drop(ws));ws.addEventListener('error',()=>this.drop(ws));
   ws.send(JSON.stringify({ev:'hello',d:this.tree,t:Date.now()}));return new Response(null,{status:101,webSocket:pair[0]});}
  if(req.method==='POST'){let o=null;try{o=await req.json();}catch(_){}const r=o?this.op(o):{ok:false,st:400};return new Response(JSON.stringify(r),{headers:Object.assign({'content-type':'application/json'},cors)});}
  return new Response('?',{status:400,headers:cors});}
 msg(ws,msg){if(typeof msg!=='string'||msg.length>20000)return;let o=null;try{o=JSON.parse(msg);}catch(_){return;}
  if(o.op==='odc'){const a=ws._odc;if(OK_PATH.test(String(o.p||''))&&a.length<8&&!a.includes(o.p))a.push(o.p);return;}
  if(o.op==='ping'){try{ws.send(JSON.stringify({i:o.i,ok:true,t:Date.now()}));}catch(_){}return;}
  const r=this.op(o,ws);if(o.i!=null){try{ws.send(JSON.stringify(Object.assign({i:o.i},r)));}catch(_){}}}
 drop(ws){if(!this.socks.has(ws))return;this.socks.delete(ws);for(const p of ws._odc||[]){if(this.get(p)!=null){this.set(p,null);this.cast({ev:'put',p,d:null});}}if(!this.socks.size)this.tree={};}
}
