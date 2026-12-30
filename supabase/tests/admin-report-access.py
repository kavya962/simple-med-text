import asyncio, argparse
from pathlib import Path
from playwright.async_api import async_playwright, expect
from lovable_playwright_defaults import signed_in_context

async def main(expected):
 env={}
 for line in Path('.env').read_text().splitlines():
  if '=' in line:
   key,value=line.split('=',1); env[key]=value.strip().strip('"').strip("'")
 async with async_playwright() as p:
  browser=await p.chromium.launch(headless=True)
  context=await signed_in_context(browser,viewport={'width':1280,'height':1800})
  page=await context.new_page()
  try:
   await page.goto('http://localhost:8080/admin/reports',wait_until='domcontentloaded')
   await expect(page.get_by_role('heading',name='Patient reports',exact=True)).to_be_visible()
   async def call(body, signed=True):
    return await page.evaluate('''async ({url,key,body,signed}) => {
     const stored = Object.keys(localStorage).find(k => k.startsWith('sb-') && k.endsWith('-auth-token'));
     const token = stored ? JSON.parse(localStorage.getItem(stored)).access_token : null;
     const headers = {'apikey':key,'Content-Type':'application/json'};
     if (signed) headers.Authorization = 'Bearer ' + token;
     const response = await fetch(url+'/rest/v1/rpc/admin_report_list',{method:'POST',headers,body:JSON.stringify(body)});
     return {status:response.status,data:await response.json()};
    }''',{'url':env['VITE_SUPABASE_URL'],'key':env['VITE_SUPABASE_PUBLISHABLE_KEY'],'body':body,'signed':signed})
   seen=[]; body={}
   while True:
    result=await call(body)
    assert result['status']==200,'Admin access failed'
    data=result['data']; rows=data['reports']; seen.extend(r['id'] for r in rows)
    if not data['has_more']: break
    assert rows,'Pagination cannot advance'
    last=rows[-1]; body={'_before_time':last['created_at'],'_before_id':last['id']}
   assert len(seen)==expected and len(set(seen))==expected,'All reports must be accessible exactly once'
   print('PASS: admin can read all reports across pages without duplicates')
   assert (await call({'_search':'no-such-report-785904'}))['data']['reports']==[]
   print('PASS: server-side search has no false matches')
   assert (await call({'_search':'x'*201}))['status']==400
   print('PASS: oversized searches rejected')
   assert (await call({},False))['status'] in (401,403)
   print('PASS: unsigned requests cannot read reports')
  finally: await browser.close()

if __name__=='__main__':
 parser=argparse.ArgumentParser();parser.add_argument('--expected-total',type=int,required=True)
 asyncio.run(main(parser.parse_args().expected_total))
