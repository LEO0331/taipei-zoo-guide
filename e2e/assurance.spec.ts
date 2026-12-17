import {expect,test} from '@playwright/test';
import {createRequire} from 'node:module';
import {readFile} from 'node:fs/promises';
const require=createRequire(import.meta.url);

test.describe('dataset admission and accessibility',()=>{
 test.use({serviceWorkers:'block'});
 test.beforeEach(async({page})=>{await page.emulateMedia({reducedMotion:'reduce'});});
 test('failed dataset stays unavailable and can retry independently',async({page})=>{
  let fail=true;
  await page.route('**/data/zoo-animals.json',route=>fail?route.fulfill({status:503,body:'synthetic'}):route.continue());
  await page.goto('/');
  await expect(page.getByRole('alert')).toContainText('並非零筆紀錄');
  await page.getByRole('button',{name:'資料與說明',exact:true}).click();
  await page.getByRole('button',{name:'資料說明',exact:true}).click();
  await expect(page.locator('.notes-page')).toBeVisible();
  await page.getByRole('button',{name:'探索動物園',exact:true}).click();
  fail=false;
  await page.getByRole('button',{name:'重試',exact:true}).click();
  await expect(page.locator('.animal-card').first()).toBeVisible();
  await expect(page.getByRole('alert')).toHaveCount(0);
 });
 test('loads a single survey year without the full data file',async({page})=>{
  const requests:string[]=[];page.on('request',request=>requests.push(request.url()));
  await page.goto('/');
  await page.getByRole('button',{name:'自然與野生動物',exact:true}).click();
  await page.getByRole('button',{name:'生物多樣性',exact:true}).click();
  const select=page.getByTestId('partition-controls').locator('select');
  await expect(select.locator('option').nth(1)).toBeAttached();
  await select.selectOption({index:1});
  await page.getByRole('button',{name:'載入單一年度',exact:true}).click();
  await expect(page.getByTestId('partition-scope')).toContainText('非全資料集',{timeout:60000});
  await expect(page.locator('.biodiversity-table tbody tr').first()).toBeVisible();
  expect(requests.some(url=>url.includes('/data/biodiversity-partitions/')&&url.endsWith('.json'))).toBe(true);
  expect(requests.some(url=>url.endsWith('/data/taipei-biodiversity-species-survey-points.json'))).toBe(false);
  await page.locator('.biodiversity-table tbody tr').first().focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.detail-panel')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('.detail-panel')).toHaveCount(0);
 });
 test('bilingual notes accessibility and visual baseline',async({page},info)=>{
  await page.goto('/');
  const en=info.project.name==='desktop';
  if(en)await page.getByRole('button',{name:'English',exact:true}).click();
  await page.getByRole('button',{name:en?'Data & Notes':'資料與說明',exact:true}).click();
  // Notes is the last secondary navigation destination in either language.
  await page.getByRole('button',{name:en?'Data Notes':'資料說明',exact:true}).click();
  await expect(page.locator('.notes-page')).toBeVisible();
  await page.addScriptTag({path:require.resolve('axe-core/axe.min.js')});
  const violations=await page.evaluate(async()=>{
   const axe=(window as unknown as {axe:{run:(selector:string,options:unknown)=>Promise<{violations:{id:string}[]}>}}).axe;
   return (await axe.run('.app',{runOnly:{type:'rule',values:['button-name','aria-valid-attr','aria-valid-attr-value','aria-required-attr','aria-roles','label']}})).violations.map(v=>v.id);
  });
  expect(violations).toEqual([]);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await page.evaluate(()=>document.fonts.ready);
  const image=await page.locator('.app').screenshot({animations:'disabled',caret:'hide'});
  const name=en?'en-desktop.png':'zh-mobile.png';
  let expected:Buffer|undefined;
  try{expected=await readFile('test/goldens/'+name);}catch(error){if((error as NodeJS.ErrnoException).code!=='ENOENT')throw error;}
  if(!expected){
   const base64=image.toString('base64');
   for(let i=0;i<base64.length;i+=12000)console.log('GOLDEN_CHUNK '+name+' '+i+' '+base64.slice(i,i+12000));
   console.log('GOLDEN_END '+name+' '+base64.length);
   throw Error('Missing reviewed visual baseline: '+name);
  }
  expect(image.equals(expected)).toBe(true);
 });
});
test('verified shell works without network',async({page,context})=>{
 await page.goto('/');
 await expect(page.locator('.animal-card').first()).toBeVisible();
 await page.waitForFunction(()=>Boolean(navigator.serviceWorker.controller),{},{timeout:90000});
 await context.setOffline(true);
 await page.reload();
 await expect(page.locator('.animal-card').first()).toBeVisible();
 await page.getByRole('button',{name:'資料與說明',exact:true}).click();
 await page.getByRole('button',{name:'資料說明',exact:true}).click();
 await expect(page.locator('.notes-page')).toBeVisible();
 await context.setOffline(false);
});
