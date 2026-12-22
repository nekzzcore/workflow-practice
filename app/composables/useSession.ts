import type { User } from '../../shared/workflow'
export const useSession=()=>{
 const user=useState<User|null>('wf-user',()=>null)
 const api=useRequestFetch()
 async function refresh(){try{user.value=await api<User>('/api/auth/me')}catch{user.value=null}return user.value}
 async function logout(){await $fetch('/api/auth/logout',{method:'POST'});user.value=null;await navigateTo('/login')}
 return {user,refresh,logout}
}
export function readableError(err:unknown){const e=err as {statusCode?:number;status?:number};const s=e?.statusCode||e?.status;return s===401?'Сеанс истёк. Войдите снова.':s===403?'Недостаточно прав.':s===409?'Конфликт данных. Обновите заявку.':s===422?'Проверьте введённые данные.':'Сервис временно недоступен. Повторите попытку.'}
