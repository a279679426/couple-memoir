/* Original portrait card, rendered locally once for both preview and PNG export. */
(function(){
 const core=window.LittleDaysCardCore;let seeded=false,valid=false,epoch=0,lastData=null;const urls=new Set();
 const palettes={night:{bg:'#101526',ink:'#f7f2f4',soft:'#b6b1c3',line:'#ffffff25',accent:'#f1b6cd',glow:'#653e64'},mist:{bg:'#e5eef2',ink:'#244653',soft:'#667f8a',line:'#24465330',accent:'#396e7f',glow:'#c3d9e0'},rose:{bg:'#f5e6eb',ink:'#653f51',soft:'#987889',line:'#653f512a',accent:'#ae5c7b',glow:'#e7c7d4'}};
 function text(ctx,value,x,y,max,size,color,family="'Songti SC','STSong','SimSun',serif",weight='400'){
  while(size>16){ctx.font=`${weight} ${size}px ${family}`;if(ctx.measureText(value).width<=max)break;size--}ctx.fillStyle=color;ctx.fillText(value,x,y);return size;
 }
 function lines(ctx,value,x,y,width,size,color,lineHeight,maxLines=3){ctx.font=`${size}px 'PingFang SC','Microsoft YaHei',sans-serif`;ctx.fillStyle=color;const split=core.wrap(value,s=>ctx.measureText(s).width,width);for(let i=0;i<Math.min(split.length,maxLines);i++)ctx.fillText(split[i],x,y+i*lineHeight)}
 function heart(ctx,x,y,size,color){ctx.save();ctx.translate(x,y);ctx.scale(size/30,size/30);ctx.beginPath();ctx.moveTo(0,12);ctx.bezierCurveTo(-25,-4,-12,-22,0,-10);ctx.bezierCurveTo(12,-22,25,-4,0,12);ctx.fillStyle=color;ctx.fill();ctx.restore()}
 function paint(canvas,data){
  canvas.width=1080;canvas.height=1440;const ctx=canvas.getContext('2d'),p=palettes[data.theme];ctx.fillStyle=p.bg;ctx.fillRect(0,0,1080,1440);
  const glow=ctx.createRadialGradient(70,40,0,70,40,1100);glow.addColorStop(0,p.glow);glow.addColorStop(1,p.bg);ctx.fillStyle=glow;ctx.fillRect(0,0,1080,1440);
  let seed=2711;const rand=()=>{seed=(seed*16807)%2147483647;return(seed-1)/2147483646};for(let i=0;i<105;i++){ctx.globalAlpha=data.theme==='night'?.18+rand()*.32:.1+rand()*.15;ctx.fillStyle=p.ink;ctx.beginPath();ctx.arc(30+rand()*1020,25+rand()*1390,rand()*1.6+.5,0,Math.PI*2);ctx.fill()}ctx.globalAlpha=1;
  ctx.strokeStyle=p.line;ctx.lineWidth=2;ctx.beginPath();ctx.roundRect(48,48,984,1344,36);ctx.stroke();ctx.textAlign='center';
  text(ctx,data.asOf.replaceAll('-',' / '),540,143,800,24,p.soft,"'PingFang SC',sans-serif");
  text(ctx,data.names[0],298,257,360,66,p.ink);text(ctx,data.names[1],782,257,360,66,p.ink);heart(ctx,540,235,43,p.accent);
  lines(ctx,data.quote||'把每一个有你的日子，好好收藏。',540,330,820,29,p.ink,44,2);
  ctx.strokeStyle=p.line;ctx.beginPath();ctx.moveTo(420,444);ctx.lineTo(660,444);ctx.stroke();
  text(ctx,data.label,540,570,820,34,p.ink,"'PingFang SC','Microsoft YaHei',sans-serif",'500');
  let size=224;ctx.font=`500 ${size}px 'Helvetica Neue',Arial,sans-serif`;while(ctx.measureText(String(data.count)).width>655){ctx.font=`500 ${--size}px 'Helvetica Neue',Arial,sans-serif`}
  const number=String(data.count),width=ctx.measureText(number).width;ctx.textAlign='left';ctx.fillStyle=p.accent;ctx.fillText(number,(1080-width-80)/2,815);text(ctx,'天',(1080+width-80)/2+20,807,65,43,p.ink,"'PingFang SC',sans-serif");ctx.textAlign='center';
  text(ctx,data.origin,540,898,800,23,p.soft,"'PingFang SC',sans-serif");if(data.target)text(ctx,'下一次 '+data.target,540,940,800,21,p.soft,"'PingFang SC',sans-serif");
  ctx.strokeStyle=p.line;ctx.beginPath();ctx.moveTo(190,1030);ctx.lineTo(476,1030);ctx.moveTo(604,1030);ctx.lineTo(890,1030);ctx.stroke();heart(ctx,540,1029,21,p.accent);
  const stats=[];if(data.romance)stats.push(['相恋',data.romance]);if(data.marriage)stats.push(['婚姻',data.marriage]);
  if(stats.length){stats.forEach(([label,d],i)=>{const x=stats.length===1?540:i===0?310:770;text(ctx,label,x,1112,380,23,p.soft,"'PingFang SC',sans-serif");text(ctx,`${d.years} 年 ${d.days} 天`,x,1180,380,43,p.ink,"'PingFang SC',sans-serif",'500')});if(stats.length===2){ctx.beginPath();ctx.moveTo(540,1080);ctx.lineTo(540,1210);ctx.stroke()}}
  else text(ctx,'往后的故事，我们一起写。',540,1153,800,30,p.ink);
  text(ctx,(data.brand||'两人之间')+' · 专属纪念卡',540,1320,800,21,p.soft,"'PingFang SC',sans-serif");
 }
 function seed(){const form=$('#memory-card-form');form.elements.name1.value=state.names[0]||'';form.elements.name2.value=state.names[1]||'';form.elements.start.value=state.start||'';form.elements.quote.value='始于相遇，珍藏每一个有你的日子。';form.elements.start.max=today();form.elements.marriage.max=today();const select=form.elements.occasion;select.replaceChildren();for(const [id,label]of [['start','相恋纪念日'],...state.anniversaries.map(x=>[x.id,x.title]),['custom','自定义纪念日']]){const opt=document.createElement('option');opt.value=id;opt.textContent=label;select.append(opt)}seeded=true;}
 function input(){const d=Object.fromEntries(new FormData($('#memory-card-form')));return{...d,asOf:today(),brand:state.site?.title||'两人之间'}}
 function update(){
  if(!ready||!seeded)return;epoch++;const d=input(),countdown=d.mode==='anniversary';$('#card-event-fields').hidden=!countdown;$('#card-custom-event').hidden=!countdown||d.occasion==='start';
  const chosen=state.anniversaries.find(x=>x.id===d.occasion);if(chosen){d.eventTitle=chosen.title;d.eventDate=chosen.date;$('#card-event-title').value=chosen.title;$('#card-event-date').value=chosen.date}
  $('#card-event-title').readOnly=!!chosen;$('#card-event-date').readOnly=!!chosen;
  try{lastData=core.build(d);paint($('#memory-card-canvas'),lastData);valid=true;$('#card-validation').textContent='1080 × 1440 PNG · 预览即下载效果';$('#card-empty').hidden=true;$('#memory-card-canvas').hidden=false;$('#memory-card-canvas').setAttribute('aria-label',lastData.names.join('和')+'的纪念卡：'+lastData.label+' '+lastData.count+' 天');}
  catch(e){valid=false;lastData=null;$('#card-validation').textContent=e.message;$('#card-empty').hidden=false;$('#card-empty').textContent=e.message;$('#memory-card-canvas').hidden=true;}
  $('#download-memory-card').disabled=!valid;$('#preview-memory-card').disabled=!valid;
 }
 function render(){if(!ready)return;if(!seeded){seed();update()}}
 async function download(button){
  if(!ready||!valid)return;const token=epoch,canvas=$('#memory-card-canvas'),snapshot=lastData;button.disabled=true;$('#card-download-note').textContent='正在生成图片……';
  try{const blob=await new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('图片未能生成，请重试。')),'image/png'));
   if(!ready||epoch!==token)return;const url=URL.createObjectURL(blob);urls.add(url);const a=document.createElement('a');a.href=url;a.download='纪念卡-'+snapshot.names.join('和').replace(/[\\/:*?"<>|\u0000-\u001f]/g,'')+'-'+snapshot.asOf+'.png';document.body.append(a);a.click();a.remove();setTimeout(()=>{if(urls.delete(url))URL.revokeObjectURL(url)},60000);$('#card-download-note').textContent='图片已生成。手机端可在下载记录中保存到相册。';
  }catch(e){if(ready&&epoch===token){$('#card-download-note').textContent=e.message;toast(e.message)}}finally{if(ready&&epoch===token)button.disabled=false}
 }
 $('#memory-card-form').addEventListener('input',update);$('#memory-card-form').addEventListener('change',update);$('#memory-card-form').addEventListener('submit',e=>e.preventDefault());
 $('#download-memory-card').onclick=e=>download(e.currentTarget);
 $('#preview-memory-card').onclick=()=>{if(!needReady()||!valid)return;modal('纪念卡预览','<p class="form-help">下载后可分享给喜欢的人，记录此刻。</p><img class="memory-card-large" alt="纪念卡预览"><div class="form-actions"><button class="outline" id="close-card-preview">返回编辑</button><button class="primary" id="download-card-preview">下载图片</button></div>');$('#modal').classList.add('memory-card-modal');$('#modal .memory-card-large').src=$('#memory-card-canvas').toDataURL('image/png');$('#close-card-preview').onclick=close;$('#download-card-preview').onclick=e=>download(e.currentTarget);$('#modal').addEventListener('close',()=>$('#modal').classList.remove('memory-card-modal'),{once:true})};
 window.addEventListener('little-days-page-change',render);
 window.LittleDaysCards={render,reset(){epoch++;seeded=false;valid=false;lastData=null;$('#memory-card-form').reset();const c=$('#memory-card-canvas');c.getContext('2d').clearRect(0,0,c.width,c.height);c.hidden=true;$('#card-empty').hidden=false;$('#card-empty').textContent='填写日期，生成你们的第一张纪念卡。';$('#card-download-note').textContent='';$('#download-memory-card').disabled=true;$('#preview-memory-card').disabled=true;for(const u of urls)URL.revokeObjectURL(u);urls.clear();$('#modal .memory-card-large')?.remove()}};
 if(ready)render();
})();
