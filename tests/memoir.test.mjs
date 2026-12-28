import test from 'node:test';import assert from 'node:assert/strict';import {mkdtemp,rm,readFile} from 'node:fs/promises';import {join,resolve} from 'node:path';import {tmpdir} from 'node:os';import {randomUUID,createHash} from 'node:crypto';
import {createApplication} from '../dist-node/application.mjs';

test('memoir media and chapter metadata survive editing and full backup restoration',async t=>{
 const dataDir=await mkdtemp(join(tmpdir(),'memoir-tests-')),origin='http://127.0.0.1:5800';const app=createApplication({root:resolve('dist-node'),dataDir,origin});
 t.after(async()=>{await app.close();await rm(dataDir,{recursive:true,force:true})});
 const call=(path,{method='GET',body,cookie,form}={})=>app.dispatch(new Request(origin+path,{method,headers:{Origin:origin,'cf-connecting-ip':'127.0.0.1',...(cookie?{Cookie:cookie}:{}),...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:form?{body:form}:{})}));
 const setup=await call('/api/setup',{method:'POST',body:{passwords:['memoir-owner','memoir-partner'],confirmations:['memoir-owner','memoir-partner']}});assert.equal(setup.status,200);
 const cookie=setup.headers.get('set-cookie').split(';')[0];
 const op=(kind,payload)=>call('/api/home',{method:'POST',cookie,body:{id:randomUUID(),kind,payload}});
 const view=async()=> (await (await call('/api/home',{cookie})).json());
 const f=new FormData();f.set('photo',new File([new Uint8Array([255,216,255,224,12,34,255,217])],'photo.jpg',{type:'image/jpeg'}));f.set('caption','一起看海');f.set('album','第一次旅行');
 const upload=await call('/api/photos',{method:'POST',cookie,form:f});assert.equal(upload.status,200);const photo=await upload.json();
 const story=randomUUID(),wish=randomUUID();
 await t.test('upload accepts a named album, exposed in reading API and private backup',async()=>{
  assert.equal((await view()).state.photos[0].album,'第一次旅行');assert.equal((await (await call('/api/backup',{cookie})).json()).state.photos[0].album,'第一次旅行');
 });
 await t.test('chapter, same-day order and photo links are stored; unknown photos cannot be attached',async()=>{
  const payload={id:story,title:'海边的这一天',text:'海风吹过来的时候，我们一起笑了。',date:'2024-05-20',chapter:'第一次旅行',sortOrder:2,photoIds:[photo.id]};
  assert.equal((await op('story.add',payload)).status,200);const s=(await view()).state.stories[0];assert.equal(s.chapter,payload.chapter);assert.equal(s.sortOrder,2);assert.deepEqual(s.photoIds,[photo.id]);
  assert.equal((await op('story.add',{...payload,id:randomUUID(),photoIds:[randomUUID()]})).status,409);
  assert.equal((await op('story.update',{...payload,photoIds:[photo.id,photo.id],expectedUpdatedAt:0})).status,400);
  assert.equal((await op('story.update',{...payload,sortOrder:-1,expectedUpdatedAt:0})).status,400);
  assert.equal((await op('story.update',{...payload,chapter:'字'.repeat(41),expectedUpdatedAt:0})).status,400);
 });
 await t.test('photo albums use conflict checks independently of captions and dates',async()=>{
  const p=(await view()).state.photos[0];const payload={caption:p.caption,created_at:p.created_at,expectedCaption:p.caption,expectedDate:p.created_at,album:'海边旅行',expectedAlbum:'第一次旅行'};
  assert.equal((await call(photo.url,{method:'PATCH',cookie,body:payload})).status,200);
  assert.equal((await call(photo.url,{method:'PATCH',cookie,body:{...payload,album:'过期设备'}})).status,409);
  assert.equal((await view()).state.photos[0].album,'海边旅行');
 });
 await t.test('completed wishes can link to memories, without losing completion state',async()=>{
  await op('wish.add',{id:wish,text:'一起去海边'});await op('wish.toggle',{id:wish,done:true});
  assert.equal((await op('wish.update',{id:wish,text:'一起去海边',storyId:story,expectedUpdatedAt:0})).status,200);
  const row=(await view()).state.wishes[0];assert.equal(row.done,true);assert.equal(row.storyId,story);
 });
 await t.test('restoration retains chapter, photo link, album and wish-to-story relationship',async()=>{
  const backup=await(await call('/api/backup',{cookie})).json();const now=await view();
  const r=await call('/api/restore',{method:'POST',cookie,body:{confirmation:'恢复小屋',expectedRevision:now.revision,data:backup.state}});assert.equal(r.status,200,await r.clone().text());
  const result=(await r.json()).state;assert.equal(result.stories[0].chapter,'第一次旅行');assert.deepEqual(result.stories[0].photoIds,[photo.id]);assert.equal(result.photos[0].album,'海边旅行');assert.equal(result.wishes[0].storyId,result.stories[0].id);
 });
 await t.test('removed photos cannot be read or newly attached, while story text remains intact',async()=>{
  assert.equal((await call(photo.url,{method:'DELETE',cookie})).status,200);assert.equal((await call(photo.url,{cookie})).status,404);
  const s=(await view()).state.stories[0];assert.equal(s.text,'海风吹过来的时候，我们一起笑了。');
  assert.equal((await op('story.update',{...s,expectedUpdatedAt:s.updatedAt||0})).status,409);
  assert.equal((await op('story.update',{...s,photoIds:[],expectedUpdatedAt:s.updatedAt||0})).status,200);
 });
 await t.test('book, gallery and presentation resources are locally served and private data stays protected',async()=>{
  for(const path of ['/memory-card-core.js','/memory-card.js','/memory-card.css','/ludo.js','/ludo-core.js','/ludo.css','/vendor/couple-ludo-rules.js','/memoir.js','/memoir.css','/vendor/page-flip.js','/vendor/photoswipe.js','/vendor/photoswipe.css'])assert.equal((await call(path)).status,200,path);
  assert.equal((await call('/api/home')).status,401);assert.equal((await call('/vendor/../../.env')).status,404);
 });
});

test('vendor manifest pins package versions and retains the actual licenses',async()=>{
 const manifest=JSON.parse(await readFile('public/vendor/manifest.json','utf8'));assert.deepEqual(manifest.map(p=>p.package),['photoswipe','page-flip']);
 for(const p of manifest){assert.equal(p.license,'MIT');assert.match(p.integrity,/^sha512-/);for(const f of p.files){const bytes=await readFile('public/vendor/'+f);assert.ok(bytes.length>200);if(f.endsWith('LICENSE'))assert.match(bytes.toString(),/Permission is hereby granted/);}}
});
