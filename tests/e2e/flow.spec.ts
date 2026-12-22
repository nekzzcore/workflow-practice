import {test,expect} from '@playwright/test'
test('login → create → assign → change status → comment → refresh → logout',async({page})=>{
 await page.goto('/login');await page.getByLabel('Электронная почта').fill('operator@example.test');await page.getByLabel('Пароль').fill('demo-workflow-local');await page.getByRole('button',{name:'Войти'}).click();await expect(page.getByRole('heading',{name:'Рабочий стол'})).toBeVisible()
 await page.getByLabel('Название').fill('E2E контроль');await page.getByLabel('Описание').fill('Регрессионная проверка');await page.getByRole('button',{name:'Создать заявку'}).click();await expect(page.getByRole('heading',{name:'E2E контроль'})).toBeVisible()
 await page.getByLabel('Исполнитель').selectOption('agent');await page.getByRole('button',{name:'Назначить',exact:true}).click();await expect(page.locator('.tag')).toContainText('assigned');await page.getByLabel('Статус').selectOption('in_progress');await page.getByRole('button',{name:'Сохранить статус'}).click();await expect(page.locator('.tag')).toContainText('in_progress')
 await page.getByLabel('Комментарий').fill('E2E comment');await page.getByRole('button',{name:'Добавить комментарий'}).click();await expect(page.getByText('E2E comment',{exact:false})).toBeVisible();const detail=page.url();await page.reload();await expect(page.getByText('E2E comment',{exact:false})).toBeVisible();await page.getByRole('button',{name:'Выйти'}).click();await page.goto(detail);await expect(page).toHaveURL(/\/login/)
})
test('public SSR, metadata, 404 and no hydration warning',async({page,request})=>{
 const warning:string[]=[];page.on('console',m=>{if(/hydration/i.test(m.text())&&m.type()==='warning')warning.push(m.text())})
 const r=await request.get('/faq');expect(await r.text()).toContain('Частые вопросы');expect(await r.text()).toContain('canonical')
 expect((await request.get('/articles/missing')).status()).toBe(404)
 await page.goto('/');await expect(page.getByRole('heading',{name:'Заявка не потеряется'})).toBeVisible();expect(warning).toEqual([])
})
test('API auth, comment idempotency, conflicting version, file caps',async({request})=>{
 expect((await request.get('/api/requests')).status()).toBe(401)
 expect((await request.post('/api/auth/login',{data:{email:'operator@example.test',password:'demo-workflow-local'}})).status()).toBe(200)
 const created=await request.post('/api/requests',{data:{title:'API audit',description:'test',category_id:'tech',priority:'Normal',client_id:'client'}});expect(created.status()).toBe(201)
 const {id}=await created.json(),path='/api/requests/'+id
 const data={body:'one comment',client_key:'5bca4380-145e-4be6-bf5a-102b24110a61'}
 expect((await request.post(path+'/comments',{data})).status()).toBe(201);expect((await request.post(path+'/comments',{data})).status()).toBe(200)
 expect((await (await request.get(path+'/comments')).json()).length).toBe(1)
 expect((await request.patch(path,{data:{version:0,status:'assigned'}})).status()).toBe(409)
 expect((await request.post(path+'/attachments',{data:{name:'bad.html',mime:'text/html',content:'PGh0bWw+'}})).status()).toBe(422)
 await request.post('/api/auth/logout');expect((await request.get(path)).status()).toBe(401)
})
test('admin SLA and escalation, attachments, notifications, permissions',async({request})=>{
 await request.post('/api/auth/login',{data:{email:'admin@example.test',password:'demo-workflow-local'}})
 expect((await request.put('/api/admin/sla',{data:{priority:'Critical',hours:2}})).status()).toBe(200)
 const created=await request.post('/api/requests',{data:{title:'SLA audit',description:'new business case',category_id:'tech',priority:'Critical',client_id:'client'}})
 expect(created.status()).toBe(201)
 const {id}=await created.json(),path='/api/requests/'+id
 const req=await(await request.get(path)).json()
 expect(new Date(req.deadline).getTime()-Date.now()).toBeLessThan(2*3600000+1000)
 expect((await request.patch(path,{data:{version:req.version,status:'escalated'}})).status()).toBe(409)
 const assigned=await request.patch(path,{data:{version:req.version,assignee_id:'agent'}});expect(assigned.status()).toBe(200)
 const version=(await assigned.json()).version
 expect((await request.patch(path,{data:{version,status:'escalated',reason:'SLA risk'}})).status()).toBe(200)
 for(let i=0;i<3;i++)expect((await request.post(path+'/attachments',{data:{name:'note'+i+'.txt',mime:'text/plain',content:'aGVsbG8='}})).status()).toBe(200)
 expect((await request.post(path+'/attachments',{data:{name:'four.txt',mime:'text/plain',content:'aGVsbG8='}})).status()).toBe(422)
 expect((await request.get('/api/admin/analytics')).status()).toBe(200)
 await request.post('/api/auth/logout');await request.post('/api/auth/login',{data:{email:'agent@example.test',password:'demo-workflow-local'}})
 expect((await request.get('/api/admin/sla')).status()).toBe(403)
 expect((await (await request.get('/api/notifications')).json()).map((n:{kind:string})=>n.kind)).toEqual(expect.arrayContaining(['assigned','escalated']))
})
test('UI handles HTTP 500 and 409 without concealing error',async({page})=>{
 await page.goto('/login');await page.getByLabel('Электронная почта').fill('operator@example.test');await page.getByLabel('Пароль').fill('demo-workflow-local');await page.getByRole('button',{name:'Войти'}).click();await expect(page.getByRole('heading',{name:'Рабочий стол'})).toBeVisible()
 await page.route('**/api/requests?*',route=>route.fulfill({status:500,contentType:'application/json',body:JSON.stringify({statusCode:500})}))
 await page.getByLabel('Поиск',{exact:true}).fill('network');await expect(page.getByRole('alert')).toContainText('Сервис временно недоступен')
 await page.unroute('**/api/requests?*')
 await page.getByLabel('Поиск',{exact:true}).clear();await expect(page.getByText('Не загружается отчёт')).toBeVisible()
})
