export const categories = ['system','changes','comments','announcements']
const examples = [
 ['changes','Новая задача назначена вам','В проекте «Рабочее пространство» появилась задача «Подготовить макет».','task-104'],
 ['comments','Новый комментарий к задаче','Мария оставила комментарий: «Проверьте, пожалуйста, последний вариант».','task-104'],
 ['system','Обновление безопасности','Проверьте активные сессии аккаунта. Мы рекомендуем регулярно обновлять настройки.',null],
 ['announcements','Новый раздел аналитики','Теперь отчёты по проектам доступны в разделе «Обзор».','overview'],
 ['changes','Срок задачи изменён','Задача «Согласовать документацию» перенесена на 24 декабря.','task-109'],
 ['comments','Ответ на ваш комментарий','Алексей ответил на обсуждение задачи «Подготовить макет».','task-104'],
 ['system','Резервная копия готова','Сформирована резервная копия рабочих данных.',null],
 ['announcements','Плановое обслуживание','Сервис будет обновляться ночью. Работа с проектами сохранится.',null],
 ['changes','Задача перемещена в архив','Связанная задача больше недоступна.','old-task'],
 ['comments','Вас упомянули в обсуждении','Вас пригласили проверить требования к новому экрану.','task-109'],
 ['system','Настройки профиля обновлены','Изменения профиля успешно сохранены.',null],
 ['announcements','Сводка недели','Подведены итоги недели: в проектах завершено 8 задач.','overview']
]
export const objects = {'task-104':{title:'Подготовить макет',description:'Рабочее пространство · назначена вам'},'task-109':{title:'Согласовать документацию',description:'Рабочее пространство · до 24 декабря'},overview:{title:'Обзор проектов',description:'Аналитика и сводка текущего рабочего пространства'}}
export function seed() {
 const now=Date.now()
 const users={}
 for(const id of ['demo','guest']) {
  users[id]={ settings:Object.fromEntries(categories.map(c=>[c,true])), objects:id==='demo'?objects:{}, notifications:id==='demo'?examples.map(([category,title,text,objectId],i)=>({id:'n-'+(i+1),category,title,text,objectId,createdAt:new Date(now-i*5.5*3600000).toISOString(),read:i>=4&&i!==8})): [{id:'g-1',category:'system',title:'Личное уведомление тестового пользователя',text:'Этот элемент должен быть виден только второму тестовому аккаунту.',objectId:null,createdAt:new Date(now).toISOString(),read:false}]}
 }
 return users
}
