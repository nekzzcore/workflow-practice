<script setup lang="ts">
definePageMeta({middleware:'auth'});useSeoMeta({title:'Администрирование · WorkFlow',robots:'noindex'})
const {user}=useSession();if(user.value?.role!=='Admin')throw createError({statusCode:403,statusMessage:'Admin only'})
const api=useRequestFetch(),error=ref(''),notice=ref('')
const {data:plans}=await useAsyncData('sla',()=>api<{priority:string;hours:number}[]>('/api/admin/sla'),{default:()=>[]})
const {data:analytics}=await useAsyncData('analytics',()=>api<{statuses:{status:string;total:number}[];sla:{overdue:number}[];load:{name:string;total:number}[]}>('/api/admin/analytics'))
async function save(p:{priority:string;hours:number}){try{await $fetch('/api/admin/sla',{method:'PUT',body:p});notice.value='Сохранено: '+p.priority;error.value=''}catch(e){error.value=readableError(e)}}
</script>
<template><div><DeskNav/><main><h1>Администрирование</h1><p v-if="error" role="alert" class="error">{{error}}</p><p v-if="notice" role="status" class="success">{{notice}}</p><div class="grid"><section class="card"><h2>Настройки SLA</h2><form v-for="p in plans" :key="p.priority" @submit.prevent="save(p)"><label :for="p.priority">{{p.priority}} · часы</label><input :id="p.priority" v-model.number="p.hours" type="number" min="1" max="720" required><p><button>Сохранить {{p.priority}}</button></p></form></section><section v-if="analytics" class="card"><h2>Состояние заявок</h2><p v-for="s in analytics.statuses" :key="s.status">{{s.status}}: {{s.total}}</p><p>Просрочено: {{analytics.sla[0]?.overdue||0}}</p><h2>Загрузка исполнителей</h2><p v-for="a in analytics.load" :key="a.name">{{a.name}}: {{a.total}}</p></section></div></main></div></template>
