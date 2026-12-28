import test from 'node:test';import assert from 'node:assert/strict';
import {mkdtemp,rm,cp,writeFile,readdir,readFile} from 'node:fs/promises';import {tmpdir} from 'node:os';import {resolve,join} from 'node:path';import {once} from 'node:events';import {randomUUID} from 'node:crypto';import {spawnSync} from 'node:child_process';
import {createApplication} from '../dist-node/application.mjs';import {validateClientConfig} from '../server/client-config.mjs';import {initialState,applyOperation,restoreState} from '../lib/home-domain.mjs';

test('delivery configuration rejects credentials, impossible dates and unsupported themes',()=>{
 assert.throws(()=>validateClientConfig({password:'secret'}),/不支持/);
 assert.throws(()=>validateClientConfig({start:'2026-02-30'}),/日期/);
 assert.throws(()=>validateClientConfig({theme:'javascript:evil'}),/主题/);
 assert.equal(validateClientConfig({title:'我们俩'}).title,'我们俩');
});

test('portable backups retain letter ownership by member slot and customized appearance',()=>{
 const one={userId:'first-owner',slot:1,canManageSharedImport:true,photoIds:[]},two={userId:'first-partner',slot:2};
 let s=initialState();s=applyOperation(s,{kind:'letter.add',payload:{id:randomUUID(),author:'另一位',text:'另一位写的信',openDate:''}},two);
 s=applyOperation(s,{kind:'site.configure',payload:{title:'小小的家',headline:'我们的生活',subtitle:'一起记录',theme:'forest',coverPhotoId:'',expectedUpdatedAt:0}},one);
 const restored=restoreState(s,{userId:'new-customer-owner',slot:1});
 assert.equal(restored.site.title,'小小的家');assert.equal(restored.letters[0].authorSlot,2);
 assert.throws(()=>applyOperation(restored,{kind:'letter.remove',payload:{id:restored.letters[0].id}},{userId:'new-customer-owner',slot:1}),e=>e.status===403);
 assert.equal(applyOperation(restored,{kind:'letter.remove',payload:{id:restored.letters[0].id}},{userId:'new-customer-partner',slot:2}).letters.length,0);
});

test('custom delivery supports real editing, ownership, conflicts, backups and isolated data',async t=>{
 const work=await mkdtemp(join(tmpdir(),'couple-commercial-'));let app;const root=resolve(work,'release'),dataDir=resolve(work,'data');
 await cp(resolve('dist-node'),root,{recursive:true,filter:src=>!src.includes('/data')&&!src.includes('/backups')});
 await writeFile(resolve(root,'client.config.json'),JSON.stringify({names:['小南','小北'],title:'南北小屋',theme:'forest',start:'2024-01-01'}));
 async function start(){app=createApplication({root,dataDir,origin:'http://127.0.0.1:0'});app.server.listen(0,'127.0.0.1');await once(app.server,'listening');app.env.APP_ORIGIN='http://127.0.0.1:'+app.server.address().port;return app.env.APP_ORIGIN;}
 let origin=await start();t.after(async()=>{await app?.close();await rm(work,{recursive:true,force:true})});
 const call=(path,{method='GET',body,cookie}={})=>fetch(origin+path,{method,headers:{Origin:origin,...(cookie?{Cookie:cookie}:{}),...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})});
 const login=async slot=>{const r=await call('/api/auth',{method:'POST',body:{slot,password:slot===1?'test-owner':'test-partner'}});assert.equal(r.status,200);return r.headers.get('set-cookie').split(';')[0]};
 let owner,partner;const state=async cookie=>(await (await call('/api/home',{cookie})).json()).state;
 const op=(kind,payload,cookie=owner)=>call('/api/home',{method:'POST',cookie,body:{id:randomUUID(),kind,payload}});
 await t.test('first-run applies customer settings without seeding someone else’s memories',async()=>{
  const r=await call('/api/setup',{method:'POST',body:{passwords:['test-owner','test-partner'],confirmations:['test-owner','test-partner']}});assert.equal(r.status,200);
  owner=await login(1);partner=await login(2);const s=await state(owner);assert.deepEqual(s.names,['小南','小北']);assert.equal(s.site.title,'南北小屋');assert.equal(s.start,'2024-01-01');assert.equal(s.stories.length,0);assert.equal(s.photos.length,0);
 });
 let story,letter,locked,photo;
 await t.test('stories edit in place and reject stale edits and removed records',async()=>{
  story=randomUUID();assert.equal((await op('story.add',{id:story,date:'2024-05-20',title:'初见',text:'最初的文字'})).status,200);
  assert.equal((await op('story.update',{id:story,date:'2024-05-21',title:'修改标题',text:'新的文字',expectedUpdatedAt:0})).status,200);
  assert.equal((await op('story.update',{id:story,date:'2024-05-22',title:'旧设备',text:'不应覆盖',expectedUpdatedAt:0},partner)).status,409);
  const row=(await state(owner)).stories.find(x=>x.id===story);assert.equal(row.title,'修改标题');assert.equal(row.text,'新的文字');assert.equal(row.author,app.db.raw.prepare('SELECT user_id FROM members WHERE slot=1').get().user_id);
  assert.equal((await op('story.update',{id:randomUUID(),date:'2024-05-21',title:'失效',text:'文字',expectedUpdatedAt:0})).status,409);
 });
 await t.test('wish editing preserves completion and anniversary updates validate dates',async()=>{
  const w=randomUUID(),a=randomUUID();await op('wish.add',{id:w,text:'看海'});await op('wish.toggle',{id:w,done:true});
  assert.equal((await op('wish.update',{id:w,text:'一起去海边',expectedUpdatedAt:0},partner)).status,200);
  assert.equal((await state(owner)).wishes.find(x=>x.id===w).done,true);
  await op('anniversary.add',{id:a,date:'2024-05-20',title:'纪念日'});
  assert.equal((await op('anniversary.update',{id:a,date:'2024-02-30',title:'坏日期',expectedUpdatedAt:0})).status,400);
  assert.equal((await op('anniversary.update',{id:a,date:'2024-05-21',title:'新纪念日',expectedUpdatedAt:0})).status,200);
 });
 await t.test('letters are edited and removed only by their author, sealed text stays hidden',async()=>{
  letter=randomUUID();await op('letter.add',{id:letter,author:'小南',text:'写给你的话',openDate:''});
  const body={id:letter,author:'小北',text:'篡改',openDate:'',expectedUpdatedAt:0};
  assert.equal((await op('letter.update',body,partner)).status,403);assert.equal((await op('letter.remove',{id:letter},partner)).status,403);
  assert.equal((await op('letter.update',{...body,author:'小南',text:'修改自己的信'})).status,200);
  locked=randomUUID();await op('letter.add',{id:locked,author:'小南',text:'尚未开启的秘密',openDate:'2099-01-01'});
  assert.equal((await state(partner)).letters.find(x=>x.id===locked).text,'');
  assert.equal((await op('letter.update',{...body,id:locked})).status,409);
 });
 await t.test('photo metadata editing preserves the object and rejects stale versions and foreign origins',async()=>{
  const form=new FormData();form.set('photo',new File([new Uint8Array([255,216,255,224,12,34,255,217])],'test.jpg',{type:'image/jpeg'}));form.set('caption','旧说明');
  const r=await fetch(origin+'/api/photos',{method:'POST',headers:{Origin:origin,Cookie:owner},body:form});assert.equal(r.status,200);photo=await r.json();const row=(await state(owner)).photos.find(x=>x.id===photo.id);
  const body={caption:'新说明',created_at:row.created_at-86400000,expectedCaption:row.caption,expectedDate:row.created_at};
  assert.equal((await call(photo.url,{method:'PATCH',cookie:partner,body})).status,200);assert.equal((await call(photo.url,{method:'PATCH',cookie:owner,body})).status,409);
  const foreign=await fetch(origin+photo.url,{method:'PATCH',headers:{Origin:'https://evil.test',Cookie:owner,'Content-Type':'application/json'},body:JSON.stringify(body)});assert.equal(foreign.status,403);
  const img=await call(photo.url,{cookie:owner});assert.equal(img.status,200);assert.equal((await img.arrayBuffer()).byteLength,8);
 });
 await t.test('appearance configuration checks administrator, cover ownership and stale settings',async()=>{
  const cfg={title:'自己的名字',headline:'我们一起慢慢走',subtitle:'今天也想见你',theme:'rose',coverPhotoId:photo.id,expectedUpdatedAt:(await state(owner)).site.updatedAt};
  assert.equal((await op('site.configure',cfg,partner)).status,403);
  assert.equal((await op('site.configure',{...cfg,coverPhotoId:randomUUID()})).status,409);
  assert.equal((await op('site.configure',cfg)).status,200);assert.equal((await op('site.configure',cfg)).status,409);
  const r=await call('/api/backup',{cookie:owner});const b=await r.json();assert.equal(b.state.site.title,cfg.title);assert.equal(b.state.photos[0].caption,'新说明');
 });
 await t.test('customer content persists across restarts and is not overwritten by initial config',async()=>{
  await app.close();origin=await start();owner=await login(1);assert.equal((await state(owner)).site.title,'自己的名字');assert.equal((await state(owner)).stories.length,1);
 });
 await t.test('independent customer databases reject another customer’s cookies and photos',async()=>{
  const other=createApplication({root,dataDir:resolve(work,'other-customer'),origin});
  try{const req=new Request(origin+'/api/home',{headers:{Cookie:owner}});assert.equal((await other.dispatch(req)).status,401);assert.equal((await other.dispatch(new Request(origin+photo.url,{headers:{Cookie:owner}}))).status,401);assert.equal(other.db.raw.prepare('SELECT COUNT(*) AS n FROM photos').get().n,0)}finally{await other.close()}
 });
 await t.test('deletion removes records and private photo access',async()=>{
  assert.equal((await call(photo.url,{method:'DELETE',cookie:owner})).status,200);assert.equal((await call(photo.url,{cookie:owner})).status,404);
  assert.equal((await op('story.remove',{id:story})).status,200);assert.equal((await state(owner)).stories.length,0);
 });
 await t.test('delivery packaging excludes runtime data, credentials and demo images',async()=>{
  const output=resolve(work,'package');const r=spawnSync(process.execPath,['scripts/package-client.mjs','--output',output],{encoding:'utf8'});assert.equal(r.status,0,r.stderr);
  const entries=await readdir(output);assert.ok(!entries.includes('data'));assert.ok(!entries.includes('.env'));assert.ok(!entries.includes('node_modules'));assert.ok(entries.includes('LICENSE'));assert.ok(entries.includes('client.config.json'));
  const html=await readFile(resolve(output,'public/index.html'),'utf8');assert.ok(html.includes('/management.js'));assert.ok(!html.includes('童童'));assert.ok(!html.includes('瓜瓜'));
  const delivery=JSON.parse(await readFile(resolve(output,'DELIVERY.json'),'utf8'));assert.equal(delivery.includesPrivateData,false);
 });
});
