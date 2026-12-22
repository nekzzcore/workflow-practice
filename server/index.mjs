import {createServer} from 'node:http'
import {randomBytes,timingSafeEqual} from 'node:crypto'
import {readFileSync,writeFileSync,mkdirSync,renameSync,existsSync,statSync} from 'node:fs'
import {resolve,dirname,extname,sep} from 'node:path'
import {fileURLToPath} from 'node:url'
import {categories,seed} from './data.mjs'
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..')
const port=Number(process.env.PORT||4173), host=process.env.HOST||'127.0.0.1'
const dbPath=process.env.DATA_FILE||resolve(root,'var/data.json')
mkdirSync(dirname(dbPath),{recursive:true})
let users=existsSync(dbPath)?JSON.parse(readFileSync(dbPath,'utf8')):seed()
function persist(){writeFileSync(dbPath+'.tmp',JSON.stringify(users,null,2),{mode:0o600});renameSync(dbPath+'.tmp',dbPath)}
persist()
const sessions=new Map()
const cookie=(token)=>'pulse_session='+token+'; HttpOnly; SameSite=Strict; Path=/; Max-Age=28800'+(process.env.SECURE_COOKIE==='1'?'; Secure':'')
const send=(res,status,data,headers={})=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...headers});res.end(JSON.stringify(data))}
const fail=(res,status,message)=>send(res,status,{message})
async function json(req){let raw='';for await(const part of req){raw+=part;if(raw.length>4096)throw new Error('Слишком большой запрос')}return raw?JSON.parse(raw):{}}
function unread(u){return u.notifications.filter(n=>!n.read).length}
const safeEqual=(a,b)=>{if(typeof a!=='string')return false;let aa=Buffer.from(a),bb=Buffer.from(b);return aa.length===bb.length&&timingSafeEqual(aa,bb)}
const credentials={demo:process.env.DEMO_PASSWORD||'demo-pulse',guest:process.env.GUEST_PASSWORD||'guest-pulse'}
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.png':'image/png'}
createServer(async(req,res)=>{
 try {
  const url=new URL(req.url,'http://localhost'), path=url.pathname, method=req.method
  if(path.startsWith('/api/')){
   if(!['GET','HEAD'].includes(method)&&req.headers.origin){const origin=new URL(req.headers.origin);if(origin.host!==req.headers.host)return fail(res,403,'Недопустимый источник запроса')}
   if(path==='/api/session'&&method==='POST'){
    const {username,password}=await json(req)
    if(!Object.hasOwn(credentials,username)||!safeEqual(password,credentials[username]))return fail(res,401,'Неверный логин или пароль')
    for(const [key,value] of sessions)if(value.expires<Date.now())sessions.delete(key)
    const previous=req.headers.cookie?.match(/(?:^|; )pulse_session=([a-f0-9]+)/)?.[1];if(previous)sessions.delete(previous)
    const token=randomBytes(32).toString('hex');sessions.set(token,{id:username,expires:Date.now()+8*3600000});return send(res,200,{user:username},{'Set-Cookie':cookie(token)})
   }
   const token=req.headers.cookie?.match(/(?:^|; )pulse_session=([a-f0-9]+)/)?.[1],session=sessions.get(token)
   if(!session||session.expires<Date.now())return fail(res,401,'Войдите в аккаунт')
   const u=users[session.id]
   if(path==='/api/session'&&method==='GET')return send(res,200,{user:session.id})
   if(path==='/api/session'&&method==='DELETE'){sessions.delete(token);return send(res,200,{ok:true},{'Set-Cookie':cookie('')+'; Max-Age=0'})}
   if(path==='/api/notifications'&&method==='GET'){
    const filter=url.searchParams.get('category')||'all',status=url.searchParams.get('status')||'all',page=Number(url.searchParams.get('page')||1)
    if((filter!=='all'&&!categories.includes(filter))||!['all','unread'].includes(status)||!Number.isSafeInteger(page)||page<1)return fail(res,400,'Некорректный фильтр')
    const rows=u.notifications.filter(n=>(filter==='all'||n.category===filter)&&(status==='all'||!n.read)).sort((a,b)=>b.createdAt.localeCompare(a.createdAt))
    return send(res,200,{items:rows.slice((page-1)*5,page*5),page,total:rows.length,hasMore:page*5<rows.length,unread:unread(u)})
   }
   if(path==='/api/notifications/read-all'&&method==='PATCH'){u.notifications.forEach(n=>n.read=true);persist();return send(res,200,{unread:0})}
   const itemId=path.match(/^\/api\/notifications\/([\w-]+)\/read$/)?.[1]
   if(itemId&&method==='PATCH'){
    const item=u.notifications.find(n=>n.id===itemId);if(!item)return fail(res,404,'Уведомление не найдено')
    item.read=true;persist();return send(res,200,{item,unread:unread(u)})
   }
   if(path==='/api/settings'&&method==='GET')return send(res,200,{settings:u.settings})
   if(path==='/api/settings'&&method==='PATCH'){
    const {category,enabled}=await json(req);if(!categories.includes(category)||typeof enabled!=='boolean')return fail(res,400,'Некорректная настройка')
    u.settings[category]=enabled;persist();return send(res,200,{settings:u.settings})
   }
   const objectId=path.match(/^\/api\/objects\/([\w-]+)$/)?.[1]
   if(objectId&&method==='GET'){const obj=Object.hasOwn(u.objects,objectId)?u.objects[objectId]:null;return obj?send(res,200,{object:obj}):fail(res,404,'Связанный объект удалён или недоступен')}
   return fail(res,404,'Метод не найден')
  }
  if(method!=='GET')return fail(res,405,'Метод не разрешён')
  const dist=resolve(root,'dist'), file=resolve(dist,'.'+decodeURIComponent(path==='/'?'/index.html':path))
  if(!file.startsWith(dist+sep)||!existsSync(file)||!statSync(file).isFile())return fail(res,404,'Страница не найдена')
  res.writeHead(200,{'Content-Type':mime[extname(file)]||'application/octet-stream','X-Content-Type-Options':'nosniff'});res.end(readFileSync(file))
 } catch(e){if(e instanceof SyntaxError||e.message==='Слишком большой запрос')return fail(res,400,'Некорректный JSON');console.error(e.message);return fail(res,500,'Ошибка сервера')}
}).listen(port,host,()=>console.log('Pulse: http://'+host+':'+port))
