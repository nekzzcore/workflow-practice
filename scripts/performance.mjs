import { chromium } from '@playwright/test'
import {writeFile} from 'node:fs/promises'
const browser=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']}:{})
const result=[]
for(const path of ['/','/faq','/help','/articles/sla']){
 const samples=[]
 for(let i=0;i<5;i++){
  const ctx=await browser.newContext();const page=await ctx.newPage()
  const res=await page.goto('http://127.0.0.1:3101'+path,{waitUntil:'networkidle'})
  const perf=await page.evaluate(()=>{const n=performance.getEntriesByType('navigation')[0];const js=performance.getEntriesByType('resource').filter(r=>r.name.includes('.js'));return {ttfb:Math.round(n.responseStart),dom:Math.round(n.domContentLoadedEventEnd),jsBytes:js.reduce((a,r)=>a+r.transferSize,0),jsRequests:js.length}})
  samples.push({...perf,htmlBytes:(await res.body()).length});await ctx.close()
 }
 const median=key=>samples.map(x=>x[key]).sort((a,b)=>a-b)[2]
 result.push({path,ttfbMs:median('ttfb'),domMs:median('dom'),jsBytes:median('jsBytes'),jsRequests:median('jsRequests'),htmlBytes:median('htmlBytes')})
}
await browser.close();await writeFile(process.argv[2],JSON.stringify(result,null,2)+'\n');console.table(result)
