export const categories=[
 {key:'system',label:'Системные',icon:'◈',description:'Безопасность, обслуживание и изменения аккаунта'},
 {key:'changes',label:'Изменения',icon:'↗',description:'Назначение задач, изменение сроков и статусов'},
 {key:'comments',label:'Комментарии',icon:'☷',description:'Ответы, обсуждения и упоминания'},
 {key:'announcements',label:'Объявления',icon:'✦',description:'Новости, обновления и важные объявления'},
]
export const categoryByKey=(key)=>categories.find(c=>c.key===key)||{label:key,icon:'·'}
