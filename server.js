// Alerte Lycée – serveur sans dépendance (Node >= 18)
const http=require('http'),fs=require('fs'),path=require('path'),crypto=require('crypto');
const PORT=process.env.PORT||3000, PASS=process.env.PROVISEUR_PASSWORD||'';
const SECRET=process.env.SECRET||crypto.randomBytes(32).toString('hex');
const FILE=process.env.DATA_FILE||path.join(__dirname,'data.json');
const TYPES=['intrusion','confinement','incendie'];
if(PASS.length<8){console.error('Définissez PROVISEUR_PASSWORD (8 caractères minimum).');process.exit(1)}
let db={alert:{active:false,id:'0',type:'intrusion',message:'',drill:false,since:0},history:[],devices:{}};
try{db=Object.assign(db,JSON.parse(fs.readFileSync(FILE,'utf8')))}catch(e){}
const save=()=>fs.writeFile(FILE,JSON.stringify(db),()=>{});
const clients=new Map(); // res -> deviceId
const sign=t=>crypto.createHmac('sha256',SECRET).update(t).digest('hex');
const safe=(a,b)=>{a=Buffer.from(String(a));b=Buffer.from(String(b));return a.length===b.length&&crypto.timingSafeEqual(a,b)};
const mkToken=()=>{const e=Date.now()+12*3600e3;return e+'.'+sign(String(e))};
const authed=req=>{const [e,s]=(req.headers.authorization||'').replace('Bearer ','').split('.');return !!(e&&s&&+e>Date.now()&&safe(s,sign(e)))};
const tries=new Map();
const blocked=ip=>{const t=tries.get(ip);return t&&t.n>=5&&Date.now()-t.t<600000};
const fail=ip=>{const t=tries.get(ip)||{n:0,t:0};tries.set(ip,{n:t.n+1,t:Date.now()})};
const json=(res,code,o)=>{res.writeHead(code,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(o))};
const body=req=>new Promise(r=>{let b='';req.on('data',c=>{b+=c;if(b.length>10000)req.destroy()});req.on('end',()=>{try{r(JSON.parse(b||'{}'))}catch(e){r({})}})});
const online=()=>new Set(clients.values());
function broadcast(){const m='data:'+JSON.stringify({alert:db.alert,online:online().size})+'\n\n';for(const r of clients.keys())r.write(m)}
const STATIC={'/':'index.html','/index.html':'index.html','/manifest.json':'manifest.json','/sw.js':'sw.js','/icon.svg':'icon.svg'};
const MIME={html:'text/html; charset=utf-8',json:'application/json',js:'text/javascript',svg:'image/svg+xml'};
http.createServer(async(req,res)=>{
  const url=new URL(req.url,'http://x'),p=url.pathname,ip=req.socket.remoteAddress;
  res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('X-Frame-Options','DENY');
  if(p==='/api/stream'){
    const id=(url.searchParams.get('d')||'').replace(/[^\w-]/g,'').slice(0,40)||'anon';
    const name=(url.searchParams.get('n')||'Appareil').slice(0,40);
    res.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-cache','Connection':'keep-alive','X-Accel-Buffering':'no'});
    db.devices[id]={name,last:Date.now()};save();clients.set(res,id);
    res.write('retry:2000\n\n');broadcast();
    const hb=setInterval(()=>res.write(':hb\n\n'),15000);
    req.on('close',()=>{clearInterval(hb);clients.delete(res);if(db.devices[id])db.devices[id].last=Date.now();broadcast()});
    return;
  }
  if(p==='/api/login'&&req.method==='POST'){
    if(blocked(ip))return json(res,429,{error:'Trop de tentatives. Réessayez dans 10 minutes.'});
    const b=await body(req);
    if(safe(b.password||'',PASS)){tries.delete(ip);return json(res,200,{token:mkToken()})}
    fail(ip);return json(res,401,{error:'Mot de passe incorrect.'});
  }
  if(p==='/api/alert'&&req.method==='POST'){
    if(!authed(req))return json(res,401,{error:'Réservé au proviseur.'});
    const b=await body(req),now=Date.now();
    const type=TYPES.includes(b.type)?b.type:db.alert.type;
    db.alert=b.active?{active:true,id:String(now),type,message:String(b.message||'').slice(0,300),drill:!!b.drill,since:now}:{...db.alert,active:false,id:String(now),since:now};
    db.history.unshift({t:now,type,action:b.active?'Déclenchée':'Levée',drill:!!b.drill});db.history=db.history.slice(0,50);
    save();broadcast();return json(res,200,{ok:true});
  }
  if(p==='/api/devices'&&req.method==='GET'){
    if(!authed(req))return json(res,401,{error:'Non autorisé'});
    const on=online();
    return json(res,200,{devices:Object.entries(db.devices).map(([id,d])=>({id,name:d.name,last:d.last,online:on.has(id)})),history:db.history});
  }
  if(p.startsWith('/api/devices/')&&req.method==='DELETE'){
    if(!authed(req))return json(res,401,{error:'Non autorisé'});
    delete db.devices[p.split('/').pop()];save();return json(res,200,{ok:true});
  }
  if(STATIC[p]){
    const f=STATIC[p];
    return fs.readFile(path.join(__dirname,'public',f),(e,d)=>{
      if(e){res.writeHead(404);return res.end()}
      res.writeHead(200,{'Content-Type':MIME[f.split('.').pop()],'Cache-Control':f==='sw.js'?'no-cache':'public,max-age=300'});res.end(d)});
  }
  res.writeHead(404);res.end('Introuvable');
}).listen(PORT,()=>console.log('Alerte Lycée sur http://localhost:'+PORT));
