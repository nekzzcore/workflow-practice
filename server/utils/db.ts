import { PGlite } from '@electric-sql/pglite'
import pg from 'pg'
import { randomBytes, scryptSync } from 'node:crypto'
import { schema } from '../database/schema'
import { slaDefaults } from '../../shared/workflow'
type Row=Record<string,unknown>
type Query=(sql:string,params?:unknown[])=>Promise<Row[]>
let singleton:Promise<Query>|undefined
export function hashPassword(password:string,salt=randomBytes(16).toString('hex')){return salt+':'+scryptSync(password,salt,32).toString('hex')}
async function init():Promise<Query>{
  let query:Query
  if(process.env.DATABASE_URL){
    const pool=new pg.Pool({connectionString:process.env.DATABASE_URL})
    query=async (sql,params=[]) => (await pool.query(sql,params)).rows
  }else{
    const embedded=new PGlite(process.env.WORKFLOW_DB_PATH||'memory://')
    query=async (sql,params=[]) => (await embedded.query(sql,params)).rows as Row[]
  }
  for(const sql of schema.split(';').map(s=>s.trim()).filter(Boolean)) await query(sql)
  for(const [p,h] of Object.entries(slaDefaults)) await query('INSERT INTO sla VALUES($1,$2) ON CONFLICT DO NOTHING',[p,h])
  for(const [id,n] of [['support','Поддержка'],['billing','Оплата'],['tech','Технический вопрос']]) await query('INSERT INTO categories VALUES($1,$2) ON CONFLICT DO NOTHING',[id,n])
  if(process.env.WORKFLOW_DEMO==='1'){
    const pwd=process.env.WORKFLOW_DEMO_PASSWORD||'demo-workflow-local'
    for(const role of ['Client','Operator','Agent','Admin']){
      const id=role.toLowerCase()
      await query('INSERT INTO users(id,email,name,role,secret) VALUES($1,$2,$3,$4,$5) ON CONFLICT DO NOTHING',[id,id+'@example.test',role,role,hashPassword(pwd)])
    }
    await query("INSERT INTO requests(id,title,description,client_id,category_id,assignee_id,status,priority,deadline) VALUES('sample','Не загружается отчёт','Демонстрационная заявка','client','tech','agent','in_progress','High',now()+interval '24 hours') ON CONFLICT DO NOTHING")
  }
  return query
}
export async function q(sql:string,params:unknown[]=[]){singleton??=init();return (await singleton)(sql,params)}
