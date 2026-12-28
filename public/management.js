// Custom-delivery edition: all content belongs to this deployment's two members.
(function(){
 const kinds={story:{label:'故事',collection:'stories',add:'add-story',empty:'写下第一次见面，或最近一次一起出门。'},photo:{label:'照片',collection:'photos',add:'add-photo',empty:'上传你们自己的合照，随后可选为首页封面。'},anniversary:{label:'纪念日',collection:'anniversaries',add:'add-anniversary',empty:'记录生日、相识日和想一起期待的日子。'},wish:{label:'心愿',collection:'wishes',empty:'从一件下次想一起做的小事开始。'},letter:{label:'信件',collection:'letters',add:'add-letter',empty:'写一句想念，或一封约定日期打开的信。'}};
 let selected='story',search='';
 const config=()=>({title:'两人之间',headline:'把日常，写成我们的故事。',subtitle:'三餐四季，身边有你。',theme:'lavender',coverPhotoId:'',updatedAt:0,...state.site});
 function values(){const cfg=kinds[selected];return (state[cfg.collection]||[]).filter(x=>!search||[x.title,x.text,x.caption,x.date,x.author].some(t=>String(t||'').toLowerCase().includes(search.toLowerCase())))}
 function renderList(){
  const cfg=kinds[selected];$('#manage-list-title').textContent=cfg.label+'管理';$('#manage-add').textContent='＋ 添加'+cfg.label;
  const items=values();$('#manage-list').replaceChildren();
  if(!items.length){$('#manage-list').innerHTML=`<div class="manage-empty"><span>♡</span><h3>${search?'没有找到匹配的内容':'这里还没有'+cfg.label}</h3><p>${esc(search?'换一个关键词试试，或清空搜索。':cfg.empty)}</p></div>`;return}
  const fragment=document.createDocumentFragment();
  for(const item of items){
   const card=document.createElement('article');card.className='manage-row';
   const canEdit=selected!=='letter'||item.editable,canRemove=selected!=='letter'||item.removable;
   const title=item.title||item.caption||(selected==='letter'?item.author+'的信':item.text)||'未命名照片';
   const text=selected==='letter'&&item.locked?'已封存，到约定日期再打开。':selected==='wish'?(item.done?'已完成':'待完成'):item.text||'';
   const date=selected==='photo'?new Date(item.created_at).toLocaleDateString('zh-CN',{timeZone:'Asia/Shanghai'}):item.date||'';
   card.innerHTML=(selected==='photo'?`<img class="manage-thumbnail" src="${photoSource(item.id)}" alt="${esc(item.caption||'照片')}" loading="lazy">`:'')+`<div class="manage-row-copy"><h3>${esc(title)}</h3><p>${esc(text)}</p><small>${esc(date)}${item.updatedAt?' · 已编辑':''}</small></div><div class="manage-row-actions">${canEdit?'<button class="outline" data-manager-edit>编辑</button>':''}${canRemove?'<button class="text-button danger-text" data-manager-delete>删除</button>':''}${!canEdit&&!canRemove?'<small>对方的信件</small>':''}</div>`;
   card.querySelector('[data-manager-edit]')?.addEventListener('click',()=>edit(selected,item.id));
   card.querySelector('[data-manager-delete]')?.addEventListener('click',()=>removeItem(selected,item.id));fragment.append(card);
  }
  $('#manage-list').append(fragment);
 }
 function render(){
  if(!ready)return;
  const c=config();document.body.dataset.theme=c.theme;
  const brand=document.querySelector('.brand>span:last-child');brand.replaceChildren(document.createTextNode(c.title));const small=document.createElement('small');small.textContent='只属于你们的纪念册';brand.append(small);
  document.querySelector('.hero-copy h1').textContent=c.headline;
  document.querySelector('.photo-caption').textContent=c.subtitle||'想和你，把日子过得很慢。';
  document.querySelectorAll('.avatars i').forEach((el,i)=>el.textContent=Array.from(state.names[i]||'♡')[0]);
  let img=$('#custom-cover'),svg=document.querySelector('svg.landscape');const photo=state.photos.find(p=>p.id===c.coverPhotoId);
  if(photo){if(!img){img=document.createElement('img');img.id='custom-cover';img.className='landscape';svg.after(img)}img.src=photoSource(photo.id);img.alt=photo.caption||state.names.join('和')+'的合照';img.hidden=false;svg.style.display='none'}else{if(img)img.hidden=true;svg.style.display=''}
  const page=document.body.dataset.roomPage;const title=({manage:'内容管理',home:'纪念册',stories:'我们的故事',album:'照片'})[page];if(title)document.title=title+' · '+c.title;
  document.querySelector('footer>div').textContent=c.title+' · 下一段回忆，等我们一起写。';
  $('#customize-site').disabled=!me?.canManagePasswords;$('#customize-site').title=me?.canManagePasswords?'':'请第一位成员登录后修改外观';
  const stats=[['故事',state.stories.length],['照片',state.photos.length],['纪念日',state.anniversaries.length],['完成心愿',state.wishes.filter(x=>x.done).length+'/'+state.wishes.length]];
  $('#manage-summary').innerHTML=stats.map(([label,count])=>`<div><strong>${esc(count)}</strong><span>${label}</span></div>`).join('');
  $('#manage-tabs').innerHTML=Object.entries(kinds).map(([key,v])=>`<button type="button" role="tab" aria-selected="${key===selected}" data-manage-kind="${key}">${v.label}<span>${state[v.collection].length}</span></button>`).join('');renderList();
  if(window.LittleDaysMemoir)LittleDaysMemoir.render();
 }
 function edit(kind,id){
  if(!needReady())return;const cfg=kinds[kind],item=state[cfg.collection].find(x=>x.id===id);if(!item)return toast('记录已移除，请刷新。');
  if(kind==='letter'&&!item.editable)return toast(item.locked?'未来信已封存，到期后再编辑。':'只能修改自己写的信。');
  const snapshot=structuredClone(item);modal('编辑'+cfg.label);
  let html='';const area=(label,name,value,max)=>`<label class="form-field">${label}<textarea name="${name}" required maxlength="${max}">${esc(value)}</textarea></label>`;
  if(kind==='story')html=field('这一天','date','date',item.date,'required')+field('故事标题','title','text',item.title,'required maxlength="40"')+area('故事正文','text',item.text,1500);
  if(kind==='wish')html=area('想一起完成的小事','text',item.text,100)+(window.LittleDaysMemoir?LittleDaysMemoir.wishFields(item):'');
  if(kind==='anniversary')html=field('纪念日名称','title','text',item.title,'required maxlength="30"')+field('日期','date','date',item.date,'required');
  if(kind==='letter')html=field('署名','author','text',item.author,'required maxlength="20"')+area('想说的话','text',item.text,3000)+field('约定打开日期（可选）','openDate','date',item.openDate||'');
  if(kind==='photo')html=`<img class="manage-edit-photo" src="${photoSource(id)}" alt="${esc(item.caption)}">`+field('照片说明','caption','text',item.caption,'maxlength="80"')+field('照片日期','date','date',new Date(item.created_at+8*3600e3).toISOString().slice(0,10),`required max="${today()}"`);
  if(kind==='story'&&window.LittleDaysMemoir)html+=LittleDaysMemoir.storyFields(item);
  if(kind==='photo')html+=field('分册名称','album','text',item.album||'','maxlength="40" placeholder="例如：一起去旅行"');
  form(html,async d=>{
   if(kind==='photo'){
    const date=d.get('date');const unchangedDate=new Date(snapshot.created_at+8*3600e3).toISOString().slice(0,10)===date;
    const created=unchangedDate?snapshot.created_at:Math.min(Date.now(),new Date(date+'T12:00:00+08:00').getTime());
    await api('/api/photos/'+encodeURIComponent(id),{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({caption:d.get('caption'),created_at:created,expectedCaption:snapshot.caption,expectedDate:snapshot.created_at,album:d.get('album')||'',expectedAlbum:snapshot.album||''})});await refreshNow();
   }else await mutate(kind+'.update',{id,...Object.fromEntries(d),...(kind==='story'?{photoIds:d.getAll('photoIds'),sortOrder:Number(d.get('sortOrder')||0)}:{}),expectedUpdatedAt:snapshot.updatedAt||0});
   close();toast(cfg.label+'已更新');
  });$('#active-form button[type="submit"]').textContent='保存修改';
 }
 function removeItem(kind,id){
  if(!needReady())return;const item=state[kinds[kind].collection].find(x=>x.id===id);if(!item)return;
  const version=JSON.stringify(item);
  modal('删除这条'+kinds[kind].label+'？',`<p class="form-help">${esc(item.title||item.caption||item.author||item.text||'这条记录')}</p><p class="form-help">删除会同步到两台设备，无法直接撤销。需要保留时，请先下载完整备份。</p><div class="form-actions"><button class="outline" id="manager-keep">保留</button><button class="primary" id="manager-confirm-delete">确认删除</button></div>`);
  $('#manager-keep').onclick=close;$('#manager-confirm-delete').onclick=async e=>{
   e.target.disabled=true;
   try{const current=state[kinds[kind].collection].find(x=>x.id===id);if(JSON.stringify(current)!==version)throw Error('记录已变化，请关闭后重新确认。');
    if(kind==='photo'){await api('/api/photos/'+encodeURIComponent(id),{method:'DELETE'});await refreshNow()}else await mutate(kind+'.remove',{id});close();toast('已删除');
   }catch(error){toast(error.message);e.target.disabled=false}
  };
 }
 function customize(){
  if(!needReady()||!me?.canManagePasswords)return;const c=config();modal('定制你们的网站');
  const options=state.photos.map(p=>`<option value="${esc(p.id)}" ${c.coverPhotoId===p.id?'selected':''}>${esc(p.caption||'未命名照片')}</option>`).join('');
  form(field('网站名称','title','text',c.title,'required maxlength="24"')+field('首页标题','headline','text',c.headline,'required maxlength="60"')+field('封面下的一句话','subtitle','text',c.subtitle,'maxlength="100"')+`<label class="form-field">配色<select name="theme">${[['lavender','雾蓝'],['rose','玫瑰'],['forest','森林']].map(([v,t])=>`<option value="${v}" ${c.theme===v?'selected':''}>${t}</option>`).join('')}</select></label><label class="form-field">首页封面<select name="coverPhotoId"><option value="">自动选择第一张照片</option>${options}</select></label><p class="form-help">先在相册上传照片，就可以选作首页封面。网站内容仅登录后的两位成员可查看。</p>`,async d=>{await mutate('site.configure',{...Object.fromEntries(d),expectedUpdatedAt:c.updatedAt});close();toast('网站外观已更新');});
  $('#active-form button[type="submit"]').textContent='保存网站外观';
 }
 $('#manage-query').oninput=e=>{search=e.target.value;renderList()};
 $('#manage-tabs').onclick=e=>{const button=e.target.closest('[data-manage-kind]');if(!button)return;selected=button.dataset.manageKind;render()};
 $('#manage-add').onclick=()=>{const cfg=kinds[selected];if(cfg.add)return $('#'+cfg.add).click();if(!needReady())return;modal('添加一个小心愿');form(field('想一起做什么','text','text','','required maxlength="100"'),async d=>{await mutate('wish.add',{id:uid(),text:d.get('text')});close();toast('心愿已添加')})};
 $('#customize-site').onclick=customize;$('#manage-backup').onclick=fullBackupInfo;
 document.addEventListener('click',e=>{const button=e.target.closest('[data-edit-kind]');if(button)edit(button.dataset.editKind,button.dataset.editId)});
 window.addEventListener('little-days-page-change',()=>{if(ready)render()});
 window.LittleDaysManagement={render,edit,customize};
 // Keep the primary settings flow, with a clear entry into complete content management.
 const previousSettings=$('#settings').onclick;
 $('#settings').onclick=()=>{previousSettings();if(!$('#modal').open)return;const a=document.createElement('a');a.className='outline';a.href='#/manage';a.textContent='管理全部内容';a.onclick=()=>{if(!requestModalClose())return false};$('#modal-content .backup-actions').prepend(a)};
 if(ready)render();
})();
