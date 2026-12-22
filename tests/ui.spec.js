import {test,expect} from '@playwright/test'
async function login(page,account='demo'){await page.goto('/');if(account==='guest')await page.getByRole('button',{name:'Второй аккаунт'}).click();await page.getByRole('button',{name:'Войти',exact:true}).click();await expect(page.getByRole('heading',{name:'Центр уведомлений'})).toBeVisible()}
test('notification flows, pagination, filters, settings, valid and missing objects',async({page})=>{
 await login(page);await expect(page.getByTestId('unread')).toHaveText('5');await expect(page.locator('article')).toHaveCount(5)
 await page.getByRole('button',{name:'Показать ещё'}).click();await expect(page.locator('article')).toHaveCount(10)
 await page.getByRole('button',{name:'Непрочитанные'}).click();await expect(page.locator('article')).toHaveCount(5)
 await page.getByLabel('Категория').selectOption('comments');await expect(page.locator('article')).toHaveCount(1)
 await page.getByRole('link',{name:'Открыть связанный раздел'}).click();await expect(page.getByRole('dialog')).toContainText('Подготовить макет');await page.getByRole('button',{name:'Вернуться к уведомлениям'}).click()
 await page.getByRole('button',{name:'Отметить прочитанным',exact:true}).click();await expect(page.getByText('Здесь пока пусто')).toBeVisible();await expect(page.getByTestId('unread')).toHaveText('4')
 await page.getByLabel('Категория').selectOption('changes');await page.getByRole('article').filter({hasText:'Задача перемещена в архив'}).getByRole('link',{name:'Открыть связанный раздел'}).click();await expect(page.getByRole('dialog')).toContainText('Связанный объект удалён или недоступен');await page.getByRole('button',{name:'Вернуться к уведомлениям'}).click()
 await page.getByRole('button',{name:'Настройки',exact:true}).click();const s=page.getByRole('switch',{name:'Системные'});await expect(s).toHaveAttribute('aria-checked','true');await s.click();await expect(s).toHaveAttribute('aria-checked','false');await page.reload();await expect(s).toHaveAttribute('aria-checked','false')
 await page.getByRole('button',{name:'Уведомления'}).click();await page.getByRole('button',{name:'Отметить все прочитанными'}).click();await expect(page.getByTestId('unread')).toHaveText('0')
})
test('API error and recovery and second account isolation',async({page})=>{
 await login(page,'guest');await expect(page.locator('article')).toHaveCount(1);await expect(page.getByText('Личное уведомление тестового пользователя')).toBeVisible();await expect(page.getByText('Новая задача назначена вам')).toHaveCount(0)
 await page.route('**/api/notifications?**',route=>route.fulfill({status:503,contentType:'application/json',body:JSON.stringify({message:'Нет связи с API'})}));await page.getByRole('button',{name:'Непрочитанные'}).click();await expect(page.getByRole('alert')).toContainText('Нет связи с API');await page.unroute('**/api/notifications?**');await page.getByRole('button',{name:'Повторить'}).click();await expect(page.locator('article')).toHaveCount(1);await expect(page.getByRole('alert')).toHaveCount(0)
 await page.setViewportSize({width:375,height:812});expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(375)
})
