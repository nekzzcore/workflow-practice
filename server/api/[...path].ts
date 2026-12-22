import { randomUUID } from 'node:crypto'
import { z } from 'zod'
import { q } from '../utils/db'
import { actor,authenticate,sessionStart,sessionEnd } from '../utils/auth'
import { priorities,statuses,canTransition,mayRead,deadlineFor,attachmentAllowed,type RequestItem,type User } from '../../shared/workflow'
const str=(max=200)=>z.string().trim().min(1).max(max)
const fail=(code:number,msg:string):never=>{throw createError({statusCode:code,statusMessage:msg})}
function parse<T>(s:z.ZodType<T>,data:unknown):T{const r=s.safeParse(data);if(!r.success)return fail(422,'Invalid fields');return r.data}
async function requestById(id:string,u:User):Promise<RequestItem>{
 const r=(await q('SELECT * FROM requests WHERE id=$1',[id]))[0] as unknown as RequestItem|undefined
 if(!r)return fail(404,'Request not found')
 if(!mayRead(u,r))return fail(403,'Forbidden')
 return r
}
async function notify(id:string,user:string|null,kind:string,message:string){if(user)await q('INSERT INTO notifications(id,user_id,request_id,kind,message) VALUES($1,$2,$3,$4,$5) ON CONFLICT(user_id,request_id,kind) DO NOTHING',[randomUUID(),user,id,kind,message])}
function admin(u:User){if(u.role!=='Admin')fail(403,'Admin only')}
export default defineEventHandler(async e=>{
 const path=(getRouterParam(e,'path')||'').split('/')
 const m=e.method
 setHeader(e,'Cache-Control','no-store')
 if(m!=='GET'&&getHeader(e,'sec-fetch-site')==='cross-site')return fail(403,'Cross-site request rejected')
 if(path[0]==='auth'&&path[1]==='login'&&m==='POST'){
  const b=parse(z.object({email:z.email().max(254),password:str(200)}),await readBody(e))
  const id=await authenticate(b.email,b.password);await sessionStart(e,id);return {ok:true}
 }
 if(path[0]==='auth'&&path[1]==='logout'&&m==='POST'){await sessionEnd(e);return {ok:true}}
 const u=await actor(e)
 if(path[0]==='auth'&&path[1]==='me'&&m==='GET')return u
 if(path[0]==='categories'&&m==='GET')return q('SELECT * FROM categories ORDER BY name')
 if(path[0]==='users'&&m==='GET'){if(!['Operator','Admin'].includes(u.role))return fail(403,'Forbidden');return q("SELECT id,name,role,active FROM users WHERE role='Agent' ORDER BY name")}
 if(path[0]==='customers'&&m==='GET'){if(!['Operator','Admin'].includes(u.role))return fail(403,'Forbidden');return q("SELECT id,name FROM users WHERE role='Client' ORDER BY name")}
 if(path[0]==='notifications'&&m==='GET'){
  const due=await q("SELECT id,assignee_id,client_id FROM requests WHERE deadline<=now()+interval '2 hours' AND status NOT IN ('closed','resolved')")
  for(const r of due){if(r.assignee_id===u.id||r.client_id===u.id)await notify(String(r.id),u.id,'sla','Срок SLA приближается или истёк')}
  return q('SELECT * FROM notifications WHERE user_id=$1 ORDER BY created_at DESC',[u.id])
 }
 if(path[0]==='admin'){
  admin(u)
  if(path[1]==='sla'&&m==='GET')return q('SELECT * FROM sla ORDER BY hours')
  if(path[1]==='sla'&&m==='PUT'){const b=parse(z.object({priority:z.enum(priorities),hours:z.number().int().min(1).max(720)}),await readBody(e));await q('UPDATE sla SET hours=$1 WHERE priority=$2',[b.hours,b.priority]);return {ok:true}}
  if(path[1]==='analytics'&&m==='GET')return {statuses:await q('SELECT status,count(*)::int AS total FROM requests GROUP BY status'),sla:await q("SELECT count(*)::int AS overdue FROM requests WHERE deadline<now() AND status NOT IN ('resolved','closed')"),load:await q("SELECT u.name,count(r.id)::int AS total FROM users u LEFT JOIN requests r ON r.assignee_id=u.id AND r.status NOT IN ('resolved','closed') WHERE u.role='Agent' GROUP BY u.id,u.name")}
 }
 if(path[0]!=='requests')return fail(404,'Not found')
 if(!path[1]&&m==='GET'){
  const search=String(getQuery(e).q??'').slice(0,200)
  const rows=await q('SELECT r.*,c.name AS client_name,a.name AS agent_name FROM requests r JOIN users c ON c.id=r.client_id LEFT JOIN users a ON a.id=r.assignee_id WHERE (r.title ILIKE $1 OR r.description ILIKE $1) ORDER BY created_at DESC LIMIT 200',['%'+search+'%'])
  return rows.filter(r=>mayRead(u,r as unknown as RequestItem))
 }
 if(!path[1]&&m==='POST'){
  if(u.role==='Agent')return fail(403,'Forbidden')
  const b=parse(z.object({title:str(120),description:str(2000),priority:z.enum(priorities),category_id:str(),client_id:z.string().optional()}),await readBody(e))
  const client=u.role==='Client'?u.id:(b.client_id||u.id)
  if(!(await q("SELECT 1 FROM users WHERE id=$1 AND active=true",[client])).length)return fail(422,'Invalid client')
  if(!(await q('SELECT 1 FROM categories WHERE id=$1',[b.category_id])).length)return fail(422,'Invalid category')
  const hours=Number((await q('SELECT hours FROM sla WHERE priority=$1',[b.priority]))[0]?.hours)
  const id=randomUUID();await q("INSERT INTO requests(id,title,description,client_id,category_id,status,priority,deadline) VALUES($1,$2,$3,$4,$5,'open',$6,$7)",[id,b.title,b.description,client,b.category_id,b.priority,deadlineFor(new Date(),hours)])
  setResponseStatus(e,201);return {id}
 }
 const id=path[1]!
 const r=await requestById(id,u)
 if(!path[2]&&m==='GET')return r
 if(!path[2]&&m==='PATCH'){
  if(u.role==='Client')return fail(403,'Forbidden')
  const b=parse(z.object({version:z.number().int(),status:z.enum(statuses).optional(),assignee_id:z.string().optional(),reason:z.string().max(500).optional()}),await readBody(e))
  if(b.version!==r.version)return fail(409,'Version conflict')
  let status=b.status||r.status;const reason=b.reason||r.reason||''
  if(b.assignee_id!==undefined){
   if(!['Admin','Operator'].includes(u.role))return fail(403,'Forbidden')
   const a=(await q("SELECT id FROM users WHERE id=$1 AND role='Agent' AND active=true",[b.assignee_id]))[0]
   if(!a)return fail(422,'Invalid assignee')
   if(r.status==='open')status='assigned'
  }
  if(status!==r.status&&!canTransition(r.status,status,reason))return fail(409,'Invalid status transition')
  const res=await q('UPDATE requests SET assignee_id=$1,status=$2,reason=$3,version=version+1 WHERE id=$4 AND version=$5 RETURNING *',[b.assignee_id||r.assignee_id,status,reason||null,id,b.version])
  if(!res.length)return fail(409,'Version conflict')
  if(b.assignee_id!==undefined)await notify(id,b.assignee_id,'assigned','Вам назначена заявка')
  if(status==='escalated')await notify(id,r.assignee_id||r.client_id,'escalated','Заявка эскалирована')
  return res[0]
 }
 if(path[2]==='comments'){
  if(m==='GET')return q('SELECT c.id,c.body,c.created_at,u.name FROM comments c JOIN users u ON u.id=c.user_id WHERE request_id=$1 ORDER BY created_at',[id])
  if(m==='POST'){const b=parse(z.object({body:str(2000),client_key:z.uuid()}),await readBody(e));const previous=(await q('SELECT id,body FROM comments WHERE request_id=$1 AND user_id=$2 AND client_key=$3',[id,u.id,b.client_key]))[0];if(previous&&previous.body!==b.body)return fail(409,'Comment conflict');const rows=await q('INSERT INTO comments(id,request_id,user_id,body,client_key) VALUES($1,$2,$3,$4,$5) ON CONFLICT DO NOTHING RETURNING id',[randomUUID(),id,u.id,b.body,b.client_key]);const saved=rows[0]||(await q('SELECT id,body FROM comments WHERE request_id=$1 AND user_id=$2 AND client_key=$3',[id,u.id,b.client_key]))[0];if(saved?.body!==undefined&&saved.body!==b.body)return fail(409,'Comment conflict');setResponseStatus(e,rows.length?201:200);return {id:saved?.id}}
 }
 if(path[2]==='attachments'){
  if(m==='GET')return path[3]?(await q('SELECT name,mime,content FROM attachments WHERE id=$1 AND request_id=$2',[path[3],id]))[0]||fail(404,'File not found'):q('SELECT id,name,mime,size FROM attachments WHERE request_id=$1',[id])
  if(m==='POST'){const b=parse(z.object({name:str(128),mime:str(80),content:z.string().max(2800000)}),await readBody(e));const bytes=Buffer.from(b.content,'base64');const count=Number((await q('SELECT count(*)::int AS n FROM attachments WHERE request_id=$1',[id]))[0]?.n);if(!attachmentAllowed(b.mime,bytes.length,count))return fail(422,'Attachment limit or type');const aid=randomUUID();await q('INSERT INTO attachments(id,request_id,name,mime,size,content) VALUES($1,$2,$3,$4,$5,$6)',[aid,id,b.name,b.mime,bytes.length,b.content]);return {id:aid}}
 }
 return fail(404,'Not found')
})
