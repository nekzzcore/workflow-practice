import {chromium} from '@playwright/test'
import {mkdir} from 'node:fs/promises'
const browser=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']}:{})
const page=await browser.newPage({viewport:{width:1280,height:800}})
await mkdir('docs/screens',{recursive:true})
const shot=async n=>page.screenshot({path:'docs/screens/'+n+'.png',fullPage:false})
await page.goto('http://127.0.0.1:3101/');await page.getByRole('heading',{name:'Заявка не потеряется'}).waitFor();await shot('01-landing')
await page.goto('http://127.0.0.1:3101/login');await page.getByLabel('Электронная почта').fill('operator@example.test');await page.getByLabel('Пароль').fill('demo-workflow-local');await page.getByRole('button',{name:'Войти'}).click();await page.getByRole('heading',{name:'Рабочий стол'}).waitFor();await page.getByText('Не загружается отчёт').waitFor();await shot('02-desk')
await page.getByLabel('Название').fill('Ошибка синхронизации');await page.getByLabel('Описание').fill('Проверить передачу заявок в рабочей системе');await page.getByRole('button',{name:'Создать заявку'}).click();await page.getByRole('heading',{name:'Ошибка синхронизации'}).waitFor();await page.getByLabel('Исполнитель').selectOption('agent');await page.getByRole('button',{name:'Назначить',exact:true}).click();await page.getByText('assigned · Normal').waitFor();await page.getByLabel('Статус').selectOption('in_progress');await page.getByRole('button',{name:'Сохранить статус'}).click();await page.getByText('in_progress · Normal').waitFor();await page.getByLabel('Комментарий').fill('Проверка начата');await page.getByRole('button',{name:'Добавить комментарий'}).click();await page.getByText('Проверка начата',{exact:false}).first().waitFor();await shot('03-detail')
await page.getByRole('button',{name:'Выйти'}).click();await page.getByLabel('Электронная почта').fill('admin@example.test');await page.getByLabel('Пароль').fill('demo-workflow-local');await page.getByRole('button',{name:'Войти'}).click();await page.getByRole('link',{name:'Администрирование'}).click();await page.getByRole('heading',{name:'Администрирование'}).waitFor();await shot('04-admin')
await page.getByRole('button',{name:'Выйти'}).click();await page.keyboard.press('Tab');await shot('05-login')
await browser.close()
