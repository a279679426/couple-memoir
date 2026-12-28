/* Original presentation layer; local MIT components provide the book and image viewer. */
(function(){
 let mode='reading',year='',chapter='',reader=null,readerSignature='',lastRender='',lightbox=null,openEpoch=0;
 const reduced=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 const ordered=items=>[...items].sort((a,b)=>a.date.localeCompare(b.date)||(a.sortOrder||0)-(b.sortOrder||0));
 const settings=()=>({title:'两人之间',headline:'把相遇，写成一本书。',subtitle:'日子很长，我们慢慢写。',theme:'lavender',coverPhotoId:'',...state.site});
 const image=(p,classes='')=>`<img class="${classes}" data-photo-id="${esc(p.id)}" src="${photoSource(p.id)}" alt="${esc(p.caption||'我们的照片')}" loading="lazy" decoding="async">`;
 const photoButton=p=>`<button type="button" class="memory-photo" data-memoir-photo="${esc(p.id)}" aria-label="查看照片：${esc(p.caption||'我们的回忆')}">${image(p)}</button>`;
 function selectedStories(){return ordered(state.stories).filter(s=>(!year||s.date.startsWith(year))&&(!chapter||s.chapter===chapter))}
 function storyFields(item={}){
  const choices=state.photos.filter(p=>(item.photoIds||[]).includes(p.id)).concat(state.photos.filter(p=>!(item.photoIds||[]).includes(p.id)));
  return field('所属篇章（可选）','chapter','text',item.chapter||'','maxlength="40" placeholder="例如：相识的夏天"')+field('同一天的排列顺序','sortOrder','number',item.sortOrder||0,'min="0" max="9999" step="1" required')+`<fieldset class="story-photo-picker"><legend>关联照片（最多 8 张）</legend>${choices.length?'<div class="story-photo-options">'+choices.map(p=>`<label>${image(p)}<span><input type="checkbox" name="photoIds" value="${esc(p.id)}" ${(item.photoIds||[]).includes(p.id)?'checked':''}>${esc(p.caption||'未命名照片')}</span></label>`).join('')+'</div>':'<p>先在相册上传照片，再回来关联。</p>'}</fieldset>`;
 }
 function wishFields(item={}){return `<label class="form-field">关联纪念册中的故事<select name="storyId"><option value="">暂不关联</option>${ordered(state.stories).map(s=>`<option value="${esc(s.id)}" ${item.storyId===s.id?'selected':''}>${esc(s.title)}</option>`).join('')}</select></label>`}
 function storyForm(item={},wish=null){
  if(!needReady())return;modal(wish?'把完成的心愿写进纪念册':'写一页属于我们的故事');const newId=uid();
  form(field('这一天','date','date',item.date||today(),'required')+field('故事标题','title','text',item.title||'','required maxlength="40"')+`<label class="form-field">想记住的细节<textarea name="text" required maxlength="1500" placeholder="写下那天的小事，和想对彼此说的话。">${esc(item.text||'')}</textarea></label>`+storyFields(item),async data=>{
   const payload={...Object.fromEntries(data),id:newId,photoIds:data.getAll('photoIds'),sortOrder:Number(data.get('sortOrder')||0)};
   if(!state.stories.some(s=>s.id===newId))await mutate('story.add',payload);
   if(wish){const current=state.wishes.find(w=>w.id===wish.id);if(!current)throw Error('故事已保存；原心愿已被移除，未建立关联。');await mutate('wish.update',{id:current.id,text:current.text,storyId:newId,expectedUpdatedAt:current.updatedAt||0})}
   close();toast(wish?'心愿已收入纪念册':'新的一页，已为你们收藏');
  },wish?'':'story');$('#active-form button[type=submit]').textContent='收藏这一页';
 }
 function renderHome(c){
  $('#memoir-title').replaceChildren(document.createTextNode(state.names[0]||'你'));const amp=document.createElement('span');amp.textContent=' & ';$('#memoir-title').append(amp,document.createTextNode(state.names[1]||'TA'));
  $('#memoir-headline').textContent=c.headline;$('#memoir-caption').textContent=c.subtitle;$('#memoir-intro').textContent=state.intro||'从第一次见面，到平凡的一起吃饭。把照片和故事放在一起，留一本可以慢慢翻的纪念册。';
  const years=[...new Set(state.stories.map(s=>s.date.slice(0,4)))].sort();$('#memoir-span').textContent=years.length?years[0]+(years.length>1?' — '+years.at(-1):''):new Date().getFullYear();
  $('#memoir-count').textContent=state.stories.length+' 段故事 / '+state.photos.length+' 张照片';
  $('#memoir-dedication').textContent=state.start?'从 '+fmt(state.start)+' 开始，已一起走过 '+Math.max(1,daynum(today())-daynum(state.start)+1)+' 天':'献给一起走过的每一天';
  const cover=state.photos.find(p=>p.id===c.coverPhotoId)||state.photos[0];
  renderContent('#memoir-cover',cover?image(cover,'cover-real-photo'):'<div class="cover-placeholder"><span>两个人，一本书。</span><button class="outline" id="memoir-upload-cover">放入你们的第一张合照</button></div>');
  $('#memoir-upload-cover')?.addEventListener('click',addPhoto,{once:true});document.querySelector('.cover-stage').classList.toggle('has-cover',!!cover);
  renderContent('#home-chapters',years.length?years.map(y=>{const items=state.stories.filter(s=>s.date.startsWith(y));const linked=state.photos.find(p=>items.some(s=>s.photoIds?.includes(p.id)));return `<a href="#/stories" class="chapter-tile" data-open-year="${esc(y)}"><div class="chapter-art">${linked?image(linked):'<span>'+esc(y.slice(2))+'</span>'}</div><div><h3>${esc(y)}，我们的这一年</h3><p>${items.length} 段故事</p></div><span aria-hidden="true">↗</span></a>`}).join(''):'<div class="memoir-empty"><h3>第一章，等你们来写。</h3><p>从一段故事、一张合照开始。</p><button class="outline" data-write-story>写下第一段故事</button></div>');
  renderContent('#home-moments',state.photos.length?state.photos.slice(-3).map((p,i)=>`<figure class="moment-${i}">${photoButton(p)}<figcaption>${esc(p.caption||'和你在一起的一天')}</figcaption></figure>`).join(''):'<div class="memoir-empty"><p>相册还是空白，先放进一张你们的照片吧。</p><button class="outline" data-upload>添加照片</button></div>');
 }
 function readerCards(stories){
  return stories.map((s,i)=>{
   const photos=(s.photoIds||[]).map(id=>state.photos.find(p=>p.id===id)).filter(Boolean);const parts=s.text.split('\n');const long=s.text.length>170;const intro=long?Array.from(s.text).slice(0,125).join('')+'…':s.text;
   return `<article class="memoir-entry" id="memory-${esc(s.id)}"><div class="entry-date"><span>${esc(s.date.slice(0,4))}</span><strong>${esc(s.date.slice(5).replace('-','.'))}</strong></div><div class="entry-body">${s.chapter?'<p class="entry-chapter">'+esc(s.chapter)+'</p>':''}<h2>${esc(s.title)}</h2>${photos.length?'<div class="entry-photos count-'+Math.min(photos.length,3)+'">'+photos.map(photoButton).join('')+'</div>':''}${long?'<p class="entry-excerpt">'+esc(intro)+'</p><details><summary>展开这一页</summary><p>'+esc(s.text)+'</p></details>':'<p>'+esc(s.text)+'</p>'}<button class="entry-edit" data-edit-kind="story" data-edit-id="${esc(s.id)}">编辑这段回忆</button></div></article>`;
  }).join('');
 }
 function destroyReader(){if(reader){reader.destroy();reader=null}$('#flip-host').replaceChildren();const root=document.createElement('div');root.id='flip-book';$('#flip-host').append(root);readerSignature=''}
 function pageChunks(text,hasPhoto){
  const units=[];let used=0,start=0,limit=hasPhoto?5:12;const chars=Array.from(text);
  for(let i=0;i<chars.length;i++){
   used+=chars[i]==='\n'?16:1;
   if(used>=limit*16){units.push(chars.slice(start,i+1).join(''));start=i+1;used=0;limit=12;}
  }
  if(start<chars.length)units.push(chars.slice(start).join(''));return units.length?units:[''];
 }
 function makePages(stories){
  const c=settings();const cover=state.photos.find(p=>p.id===c.coverPhotoId)||state.photos[0];
  const pages=[`<article class="book-page book-cover" data-density="hard"><div class="book-page-content"><p>写给我们</p><h2>${esc(state.names[0])}<br><span>&</span><br>${esc(state.names[1])}</h2><p>${esc(c.subtitle)}</p><small>${stories.length} 段共同记忆</small></div></article>`];
  for(const s of stories){const picture=(s.photoIds||[]).map(id=>state.photos.find(p=>p.id===id)).find(Boolean);const chunks=pageChunks(s.text,!!picture);let part=0;
   for(const text of chunks){
    pages.push(`<article class="book-page"><div class="book-page-content"><small>${esc(s.date)}${s.chapter?' / '+esc(s.chapter):''}</small><h3>${esc(s.title)}${part?' · 续':''}</h3>${part===0&&picture?image(picture,'book-photo'):''}<p>${esc(text)}</p><span class="book-page-number">${pages.length}</span></div></article>`);part++;
   }
  }
  pages.push('<article class="book-page book-back" data-density="hard"><div class="book-page-content"><p>故事还在继续</p><h2>下一页，<br>等我们一起写。</h2><small>两个人的纪念册</small></div></article>');return pages;
 }
 function paintFlip(stories){
  const sig=JSON.stringify([stories,state.photos.map(p=>p.id),state.names,state.site]);if(reader&&readerSignature===sig)return;
  const oldPage=reader?.getCurrentPageIndex()||0;destroyReader();
  if(typeof St==='undefined'||!St.PageFlip){mode='reading';toast('翻页模式暂未加载，已保留普通阅读。');return renderReading()}
  const pages=makePages(stories);$('#flip-book').innerHTML=pages.join('');
  reader=new St.PageFlip($('#flip-book'),{width:380,height:570,size:'stretch',minWidth:240,maxWidth:440,minHeight:360,maxHeight:660,showCover:true,usePortrait:true,autoSize:true,mobileScrollSupport:false,disableFlipByClick:true,flippingTime:reduced()?1:650,drawShadow:true,maxShadowOpacity:.16});
  const announce=()=>{if(!reader)return;const n=reader.getCurrentPageIndex();$('#flip-status').textContent=(n+1)+' / '+reader.getPageCount();$('#flip-prev').disabled=n===0;$('#flip-next').disabled=n>=reader.getPageCount()-1};
  reader.on('flip',announce);reader.on('init',announce);reader.loadFromHTML($('#flip-book').querySelectorAll('.book-page'));readerSignature=sig;
  reader.turnToPage(Math.min(oldPage,pages.length-1));announce();
 }
 function renderReading(){
  const stories=selectedStories();const flip=mode==='flip'&&stories.length>0;
  $('#mode-reading').setAttribute('aria-pressed',String(!flip));$('#mode-flip').setAttribute('aria-pressed',String(flip));$('#mode-flip').disabled=!stories.length;
  $('#memoir-story-list').hidden=flip;$('#flip-reader').hidden=!flip;
  $('#reading-note').textContent=stories.length?stories.length+' 段故事'+(year?' / '+year:'')+(chapter?' / '+chapter:''):'这一章还没有故事，写下你们的第一个瞬间吧。';
  if(flip){if(document.body.dataset.roomPage==='stories')requestAnimationFrame(()=>paintFlip(stories))}
  else{if(reader)destroyReader();renderContent('#memoir-story-list',stories.length?readerCards(stories):'<div class="memoir-empty"><h2>故事，从这一页开始。</h2><button class="outline" data-write-story>写下第一段故事</button></div>')}
 }
 function render(){
  if(!ready)return;
  const c=settings(),sig=JSON.stringify([state.stories,state.photos,state.names,state.start,state.intro,state.site,state.wishes,document.body.dataset.roomPage]);
  if(lightbox&&!state.photos.some(p=>p.id===lightbox.currSlide?.data?.photoId)){lightbox.close();lightbox=null}
  if(lastRender===sig){if(mode==='flip'&&document.body.dataset.roomPage==='stories'&&!reader)renderReading();return}lastRender=sig;
  const years=[...new Set(state.stories.map(s=>s.date.slice(0,4)))].sort();if(year&&!years.includes(year))year='';
  const chapters=[...new Set(state.stories.map(s=>s.chapter).filter(Boolean))];if(chapter&&!chapters.includes(chapter))chapter='';
  $('#memoir-year').innerHTML='<option value="">全部年份</option>'+years.map(y=>`<option value="${y}">${y}</option>`).join('');$('#memoir-year').value=year;
  $('#memoir-chapter').innerHTML='<option value="">全部篇章</option>'+chapters.map(x=>`<option value="${esc(x)}">${esc(x)}</option>`).join('');$('#memoir-chapter').value=chapter;
  const albums=[...new Set(state.photos.map(p=>p.album).filter(Boolean))];if(apiSurface.albumSelection&&apiSurface.albumSelection!=='__unfiled'&&!albums.includes(apiSurface.albumSelection))apiSurface.albumSelection='';
  $('#album-collection').innerHTML='<option value="">全部分册</option><option value="__unfiled">未分册的照片</option>'+albums.map(x=>`<option value="${esc(x)}">${esc(x)}</option>`).join('');$('#album-collection').value=apiSurface.albumSelection;
  renderHome(c);renderReading();
  document.querySelectorAll('.wish-row').forEach(row=>{const id=row.querySelector('[data-toggle-wish]')?.dataset.toggleWish;const wish=state.wishes.find(w=>w.id===id);if(!wish?.done)return;row.querySelector('.wish-memory-link')?.remove();const linked=state.stories.find(s=>s.id===wish.storyId);const button=document.createElement('button');button.className='text-button wish-memory-link';button.textContent=linked?'翻到这段回忆':'写进纪念册';button.onclick=()=>{if(linked){year='';chapter='';location.hash='/stories';renderReading();requestAnimationFrame(()=>document.getElementById('memory-'+linked.id)?.scrollIntoView({block:'center',behavior:reduced()?'instant':'smooth'}))}else storyForm({title:wish.text},wish)};row.append(button)});
  if(document.body.dataset.roomPage!=='stories'&&reader)destroyReader();
  loadPagesPhotos();
 }
 async function dimensions(photo){const img=new Image();img.src=photoSource(photo.id);await Promise.race([img.decode(),new Promise((_,reject)=>setTimeout(()=>reject(Error('照片加载超时，请重试。')),12000))]);if(!img.naturalWidth)throw Error('照片暂时无法读取。');return {src:img.src,width:img.naturalWidth,height:img.naturalHeight,alt:photo.caption||'我们的照片',caption:photo.caption||'',photoId:photo.id}}
 async function openPhoto(id,customList){
  if(!needReady())return;const epoch=++openEpoch;
  let candidates=customList||(document.body.dataset.roomPage==='album'?albumPhotos().slice(0,albumLimit):state.photos);
  let index=candidates.findIndex(p=>p.id===id);if(index<0)return;const start=Math.max(0,index-10);candidates=candidates.slice(start,start+24);index-=start;
  try{const slides=[];for(let i=0;i<candidates.length;i+=4)slides.push(...await Promise.all(candidates.slice(i,i+4).map(dimensions)));
   if(epoch!==openEpoch||!ready)return;lightbox?.destroy();
   lightbox=new PhotoSwipe({dataSource:slides,index,bgOpacity:.96,showHideAnimationType:reduced()?'none':'fade',closeTitle:'关闭照片',zoomTitle:'缩放照片',arrowPrevTitle:'上一张',arrowNextTitle:'下一张',errorMsg:'照片暂时无法读取，请刷新后重试。',returnFocus:true});
   lightbox.on('uiRegister',()=>{lightbox.ui.registerElement({name:'memory-caption',order:9,isButton:false,appendTo:'root',onInit:(el,pswp)=>{pswp.on('change',()=>{el.textContent=pswp.currSlide?.data?.caption||''})}})});
   lightbox.on('destroy',()=>{lightbox=null});lightbox.init();
  }catch(error){toast(error.message||'照片暂时无法读取，请重试。')}
 }
 const apiSurface={render,storyFields,wishFields,openPhoto,albumSelection:'',reset(){openEpoch++;lightbox?.destroy();lightbox=null;if(reader)destroyReader();lastRender=''}};
 window.LittleDaysMemoir=apiSurface;
 $('#memoir-add-story').onclick=()=>storyForm();$('#add-story').onclick=()=>storyForm();
 $('#memoir-year').onchange=e=>{year=e.target.value;renderReading()};$('#memoir-chapter').onchange=e=>{chapter=e.target.value;renderReading()};
 $('#mode-reading').onclick=()=>{mode='reading';renderReading()};$('#mode-flip').onclick=()=>{mode='flip';renderReading()};
 $('#flip-prev').onclick=()=>{if(reader){if(reduced())reader.turnToPrevPage();else reader.flipPrev()}};$('#flip-next').onclick=()=>{if(reader){if(reduced())reader.turnToNextPage();else reader.flipNext()}};
 $('#album-collection').onchange=e=>{apiSurface.albumSelection=e.target.value;albumLimit=12;renderAlbum()};
 document.addEventListener('click',e=>{const photo=e.target.closest('[data-memoir-photo]');if(photo){openPhoto(photo.dataset.memoirPhoto);return}const chapterLink=e.target.closest('[data-open-year]');if(chapterLink){year=chapterLink.dataset.openYear;chapter='';renderReading()}if(e.target.closest('[data-write-story]'))storyForm()});
 document.addEventListener('keydown',e=>{if(mode!=='flip'||document.body.dataset.roomPage!=='stories'||!reader||$('#modal').open||/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return;if(e.key==='ArrowRight'){e.preventDefault();$('#flip-next').click()}if(e.key==='ArrowLeft'){e.preventDefault();$('#flip-prev').click()}});
 window.addEventListener('little-days-page-change',render);
 if(ready)render();
})();
