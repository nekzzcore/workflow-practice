import { createHash, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto'
import { q } from './db'
import type { User } from '../../shared/workflow'
import type { H3Event } from 'h3'
const hash=(token:string)=>createHash('sha256').update(token).digest('hex')
export async function authenticate(email:string,password:string){
 const rows=await q('SELECT * FROM users WHERE lower(email)=lower($1) AND active=true',[email])
 const u=rows[0]; const secret=String(u?.secret??'00000000000000000000000000000000:'+ '0'.repeat(64));const [salt,expected]=secret.split(':')
 if(!timingSafeEqual(scryptSync(password,salt!,32),Buffer.from(expected!,'hex'))||!u) throw createError({statusCode:401,statusMessage:'Invalid credentials'})
 return u.id as string
}
export async function sessionStart(event:H3Event,id:string){
 const token=randomBytes(32).toString('hex')
 await q('INSERT INTO sessions VALUES($1,$2,now()+interval \'8 hours\')',[hash(token),id])
 setCookie(event,'wf_session',token,{httpOnly:true,sameSite:'strict',secure:process.env.WORKFLOW_SECURE_COOKIE==='1',path:'/',maxAge:28800})
}
export async function sessionEnd(event:H3Event){const token=getCookie(event,'wf_session');if(token)await q('DELETE FROM sessions WHERE token=$1',[hash(token)]);deleteCookie(event,'wf_session',{path:'/'})}
export async function actor(event:H3Event):Promise<User>{
 const token=getCookie(event,'wf_session');if(!token)throw createError({statusCode:401,statusMessage:'Sign in required'})
 const u=(await q('SELECT u.id,u.email,u.name,u.role,u.active FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token=$1 AND s.expires_at>now() AND u.active=true',[hash(token)]))[0]
 if(!u)throw createError({statusCode:401,statusMessage:'Session expired'})
 return u as unknown as User
}
