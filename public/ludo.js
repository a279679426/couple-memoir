/* Original site UI for the selected local, pass-and-play game. No external requests. */
(function(){
 const core=window.LittleDaysLudoCore,key='two-people-ludo:v1';let game=null,warning='',savedRaw=null,lastView='',storageFailed=false;
 const names=()=>state.names?.map((x,i)=>x||'成员'+(i+1))||['成员一','成员二'];
 function load(){try{savedRaw=localStorage.getItem(key);game=savedRaw?core.normalize(JSON.parse(savedRaw)):core.fresh();if(!game){game=core.fresh();warning='旧存档无法读取，已准备新棋盘。原存档会在开始新局后更新。'}}catch{game=core.fresh();warning='浏览器未能读取存档。本次可以玩，离开后可能无法继续。'}}
 function persist(next){
  game=next;storageFailed=false;warning='';
  try{savedRaw=JSON.stringify(game);localStorage.setItem(key,savedRaw)}catch{storageFailed=true;warning='浏览器未能保存进度，请保持此页面打开。'}
  lastView='';render();
 }
 function act(fn){if(!needReady())return;try{persist(fn(game));}catch(e){toast(e.message)}}
 const playerName=i=>esc(names()[i]);
 function playerBadge(i){return `<span class="ludo-person person-${i}"><i aria-hidden="true">${i+1}</i>${playerName(i)}</span>`}
 const options=selected=>game.themes.map(t=>`<option value="${esc(t.id)}" ${t.id===selected?'selected':''}>${esc(t.name)}</option>`).join('');
 function board(){const path=core.path();return `<div class="ludo-board" role="group" aria-label="情侣飞行棋棋盘，共 49 格">${path.map(({r,c},n)=>{
  const players=game.players.map((p,i)=>p.step===n?i:-1).filter(i=>i>=0),type=n===0?'start':n===48?'finish':game.board[n],icon=({lucky:'✦',trap:'?',start:'出发',finish:'终点'})[type]||'·';
  return `<div class="ludo-tile tile-${type}${players.length?' occupied':''}" style="grid-row:${r+1};grid-column:${c+1}" aria-label="${n===0?'起点':n===48?'终点':'第 '+n+' 格'}${type==='lucky'?'，星星任务':type==='trap'?'，问号任务':''}${players.map(i=>'，'+names()[i]+'在这里').join('')}"><small aria-hidden="true">${n}</small><span class="tile-symbol" aria-hidden="true">${icon}</span><div class="ludo-pawns">${players.map(i=>`<span class="ludo-pawn pawn-${i}" aria-label="${playerName(i)}的棋子">${i+1}</span>`).join('')}</div>${n<48?`<span class="tile-arrow" aria-hidden="true">${path[n+1].c>c?'›':path[n+1].c<c?'‹':path[n+1].r>r?'⌄':'⌃'}</span>`:''}</div>`;
 }).join('')}</div>`}
 function side(){
  if(game.phase==='setup')return `<div class="ludo-panel"><span class="ludo-panel-label">今天，玩哪一种心情？</span><h2>把任务选好，<br>就出发。</h2><p>你选的主题，可能会由对方来完成。</p><form id="ludo-start-form">${game.players.map((p,i)=>`<label class="ludo-theme-select">${playerBadge(i)}<select name="theme${i}" aria-label="${playerName(i)}的任务主题">${options(p.themeId)}</select></label>`).join('')}<button class="primary" type="submit">开始这一局 <span aria-hidden="true">⚄</span></button></form><small>任务不想做？随时跳过就好。</small></div>`;
  if(game.phase==='won')return `<div class="ludo-panel ludo-win" role="status"><span class="ludo-win-mark" aria-hidden="true">⚑</span><p>这一局的终点，我们一起到了。</p><h2>${playerName(game.turn)}<br>赢啦！</h2><p>赢下一局，也别忘了夸夸对方。</p><button class="primary" data-ludo-new>再来一局</button></div>`;
  const task=game.pending;
  return `<div class="ludo-panel"><span class="ludo-panel-label">${task?'这一次，轮到你':'轮到你掷骰了'}</span>${playerBadge(task?task.executor:game.turn)}${task?`<div class="ludo-task" role="status"><span>${({lucky:'星星时刻',trap:'意外惊喜',collision:'刚好相遇'})[task.type]} / ${esc(task.themeName)}</span><h2>${esc(task.task)}</h2></div><div class="ludo-task-actions"><button class="primary" id="ludo-complete">完成，换对方</button><button class="text-button" id="ludo-skip">跳过这个任务</button></div><small>跳过不扣步数，开心最重要。</small>`:`<button class="ludo-dice" id="ludo-roll" aria-label="${playerName(game.turn)}掷骰子"><span aria-hidden="true">${['⚀','⚀','⚁','⚂','⚃','⚄','⚅'][game.lastRoll]}</span><strong>掷骰子</strong></button><p class="ludo-dice-note">${game.lastRoll?'上次掷出 '+game.lastRoll+' 点':'从起点出发，先到第 48 格获胜。'}</p>`}<div class="ludo-progress">${game.players.map((p,i)=>`<div>${playerBadge(i)}<span>${p.step} <small>/ 48</small></span><meter min="0" max="48" value="${p.step}" aria-label="${playerName(i)}的进度">${p.step}/48</meter></div>`).join('')}</div></div>`;
 }
 function render(){
  if(!ready||document.body.dataset.roomPage!=='games')return;if(!game)load();document.querySelector('.ludo-page').classList.toggle('is-playing',game.phase!=='setup');const sig=JSON.stringify([game,names(),warning,storageFailed]);if(lastView===sig)return;lastView=sig;
  $('#ludo-root').innerHTML=`<div class="ludo-save-note" role="status">${esc(warning||'同屏轮流玩 · 进度自动保存在当前浏览器')}</div><div class="ludo-layout"><div class="ludo-playfield">${board()}<div class="ludo-legend"><span><i>✦</i> 对方的任务</span><span><i>?</i> 你的任务</span><span><i>◉</i> 相遇抽任务</span></div></div>${side()}</div><div class="ludo-bottom-tools"><div>${game.history.length?`<p class="ludo-last-move">${esc(game.history.at(-1).replace(/成员([12])/g,(_,n)=>names()[Number(n)-1]))}</p>`:'<p>没有输赢压力，只有两个人的小小冒险。</p>'}</div>${game.phase!=='setup'&&game.phase!=='won'?'<button type="button" class="text-button" data-ludo-new>结束本局，重新选主题</button>':''}</div>`;
  $('#ludo-start-form')?.addEventListener('submit',event=>{event.preventDefault();const data=new FormData(event.target);act(current=>{const next=structuredClone(current);for(let i=0;i<2;i++){const id=data.get('theme'+i);if(!next.themes.some(t=>t.id===id))throw Error('主题已变化，请重新选择。');next.players[i].themeId=id}return core.start(next)});focusAction()});
  $('#ludo-roll')?.addEventListener('click',()=>{act(core.roll);focusAction()});
  $('#ludo-complete')?.addEventListener('click',()=>{act(g=>core.resolve(g));focusAction()});
  $('#ludo-skip')?.addEventListener('click',()=>{act(g=>core.resolve(g,true));focusAction()});
  document.querySelectorAll('[data-ludo-new]').forEach(b=>b.onclick=confirmNew);
 }
 function focusAction(){($('#ludo-complete')||$('#ludo-roll')||$('#ludo-root [data-ludo-new]'))?.focus({preventScroll:true})}
 function confirmNew(){modal('重新开始一局？','<p class="form-help">本局位置和待完成任务会重置，自定义主题继续保留。</p><div class="form-actions"><button class="outline" id="ludo-keep">继续这一局</button><button class="primary" id="ludo-restart">重新开始</button></div>');$('#ludo-keep').onclick=close;$('#ludo-restart').onclick=()=>{act(g=>core.fresh(g.themes));close()}}
 function themes(){
  if(!needReady())return;if(!game)load();modal('你们的任务主题',`<p class="form-help">创建、编辑自己的主题。任务只保存在当前浏览器，每个主题可放 1–80 条，每条最多 160 字。</p><div class="ludo-theme-list">${game.themes.map(t=>`<button class="outline" data-ludo-edit="${esc(t.id)}"><span>${esc(t.name)}</span><small>${t.tasks.length} 条任务 · 编辑</small></button>`).join('')}</div><button class="primary" id="ludo-new-theme">创建任务主题</button><p class="form-help">${game.phase==='setup'?'开局前，可为两个人分别选择主题。':'本局已选好主题，新建的主题可在下一局选择；当前待完成任务不会变化。'}</p>`);
  document.querySelectorAll('[data-ludo-edit]').forEach(b=>b.onclick=()=>editTheme(b.dataset.ludoEdit));$('#ludo-new-theme').onclick=()=>editTheme();
 }
 function editTheme(id){
  const theme=game.themes.find(t=>t.id===id);modal(theme?'编辑任务主题':'创建任务主题');
  form(field('主题名称','name','text',theme?.name||'','required maxlength="24" placeholder="例如：周末的小约会"')+`<label class="form-field">互动任务（一行一条）<textarea name="tasks" required maxlength="13000" placeholder="认真夸对方一句\n一起选一部电影">${esc(theme?.tasks.join('\n')||'')}</textarea></label><p class="form-help">1–80 条，每条最多 160 字。避免空行；重复任务会自动合并。</p>`,async data=>{
   const tasks=[...new Set(String(data.get('tasks')).split(/\r?\n/).map(s=>s.trim()).filter(Boolean))];
   const next=core.saveTheme(game,{id:id||'custom_'+uid(),name:String(data.get('name')).trim(),tasks});persist(next);close();toast(storageFailed?'主题已在当前页面更新，但浏览器未能保存。':'任务主题已保存');
  });$('#active-form button[type=submit]').textContent='保存主题';
  if(theme){const remove=document.createElement('button');remove.type='button';remove.className='text-button';remove.textContent='删除这个主题';remove.onclick=()=>{
   modal('删除「'+theme.name+'」？','<p class="form-help">删除后不能撤销。还在本局使用的主题需要结束本局后再删除。</p><div class="form-actions"><button class="outline" id="ludo-cancel-delete">保留主题</button><button class="primary" id="ludo-delete-theme">删除主题</button></div>');$('#ludo-cancel-delete').onclick=()=>editTheme(id);$('#ludo-delete-theme').onclick=()=>{try{persist(core.removeTheme(game,id));close();toast('主题已删除')}catch(e){toast(e.message)}}};$('#modal-content').append(remove)}
 }
 $('#ludo-themes').onclick=themes;
 window.addEventListener('little-days-page-change',render);
 window.addEventListener('storage',e=>{if(e.key!==key||!ready)return;game=null;warning='';lastView='';render()});
 window.LittleDaysLudo={render,reset(){game=null;warning='';savedRaw=null;lastView='';$('#ludo-root').replaceChildren()}};
 if(ready)render();
})();
