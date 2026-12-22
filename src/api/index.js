export async function request(path,method='GET',body){
 const res=await fetch('/api'+path,{method,headers:body?{'Content-Type':'application/json'}:{},body:body?JSON.stringify(body):undefined,credentials:'same-origin'})
 const data=await res.json().catch(()=>({}))
 if(!res.ok){const error=new Error(data.message||'Ошибка сервера ('+res.status+')');error.status=res.status;throw error}
 return data
}
