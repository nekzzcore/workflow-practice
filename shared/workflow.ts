export const roles = ['Client','Operator','Agent','Admin'] as const
export const priorities = ['Critical','High','Normal','Low'] as const
export const statuses = ['open','assigned','in_progress','escalated','resolved','closed'] as const
export type Role = typeof roles[number]
export type Status = typeof statuses[number]
export type Priority = typeof priorities[number]
export interface User { id:string; email:string; name:string; role:Role; active:boolean }
export interface RequestItem { id:string; title:string; description:string; status:Status; priority:Priority; client_id:string; assignee_id:string|null; reason:string|null; deadline:string; created_at:string; version:number; client_name?:string; agent_name?:string }
export const transitions:Record<Status,Status[]> = {open:['assigned','escalated'],assigned:['in_progress','escalated'],in_progress:['resolved','escalated'],escalated:['assigned','in_progress','resolved'],resolved:['closed','in_progress'],closed:[]}
export function canTransition(from:Status,to:Status,reason='') { return transitions[from].includes(to) && (to!=='escalated'||reason.trim().length>0) }
export const slaDefaults:Record<Priority,number>={Critical:4,High:24,Normal:48,Low:96}
export function deadlineFor(now:Date,hours:number) { return new Date(now.getTime()+hours*3600000).toISOString() }
export const attachmentTypes=['image/png','image/jpeg','application/pdf','text/plain']
export function attachmentAllowed(type:string,size:number,count:number){ return attachmentTypes.includes(type)&&size>0&&size<=2*1024*1024&&count<3 }
export function mayRead(actor:{id:string;role:Role},item:{client_id:string;assignee_id:string|null}){return actor.role==='Admin'||actor.role==='Operator'||(actor.role==='Client'&&item.client_id===actor.id)||(actor.role==='Agent'&&item.assignee_id===actor.id)}
export function latestGate(){let seq=0;return {next:()=>++seq,valid:(id:number)=>id===seq}}
export function submissionGate(){let pending=false;return {start(){if(pending)return false;pending=true;return true},end(){pending=false}}}
