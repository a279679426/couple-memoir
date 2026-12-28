/* Local two-player session adapter. Board/movement rules come from the pinned upstream bundle. */
(function(root){
 const rules=root.LittleDaysLudoRules;
 const defaults=[
  {id:'sweet',name:'心动小事',tasks:['认真夸对方三个优点。','说说最近一次觉得对方很可爱的瞬间。','给对方一个想听的鼓励。','一起回忆第一次见面的细节。','选一首歌，送给此刻的对方。','说一句平时不好意思讲的感谢。','给对方起一个今天限定的昵称。','用三个词描述你们在一起的感觉。']},
  {id:'date',name:'下次约会',tasks:['选一个下次想一起去的地方。','约好下一次一起散步的时间。','一起挑一部想看的电影。','给下一次约会起一个名字。','想一个不花钱也开心的约会。','各自推荐一家想一起吃的店。','选一道想一起做的菜。','规划一次只有半天的小旅行。']},
  {id:'memories',name:'回忆放映',tasks:['分享一张你最喜欢的合照，说说原因。','说说你记得的对方第一次笑。','回忆一次一起笑到停不下来的事。','讲一件对方可能已经忘了的小温柔。','说一个最想重温的共同瞬间。','回想一次你们一起解决的难题。','讲讲最近让你开心的一件小事。','给今年的你们想一个故事标题。']}
 ];
 const copy=x=>JSON.parse(JSON.stringify(x));
 const validThemes=list=>Array.isArray(list)&&list.length>=1&&list.length<=20&&new Set(list.map(x=>x?.id)).size===list.length&&list.every(t=>t&&typeof t.id==='string'&&/^[a-zA-Z0-9_-]{1,80}$/.test(t.id)&&typeof t.name==='string'&&t.name.trim()&&t.name.length<=24&&Array.isArray(t.tasks)&&t.tasks.length>=1&&t.tasks.length<=80&&t.tasks.every(s=>typeof s==='string'&&s.trim()&&s.length<=160));
 function fresh(themes=defaults){return {v:1,phase:'setup',themes:copy(themes),players:[{step:0,themeId:themes[0].id},{step:0,themeId:themes[Math.min(1,themes.length-1)].id}],turn:0,board:rules.generateBoardMap(),lastRoll:0,pending:null,history:[]}}
 function normalize(input){
  if(!input||input.v!==1||!validThemes(input.themes)||!['setup','roll','task','won'].includes(input.phase)||![0,1].includes(input.turn))return null;
  if(!Array.isArray(input.players)||input.players.length!==2||input.players.some(p=>!p||!Number.isInteger(p.step)||p.step<0||p.step>48||!input.themes.some(t=>t.id===p.themeId)))return null;
  if(!Array.isArray(input.board)||input.board.length!==49||input.board.some(x=>!['blank','lucky','trap'].includes(x))||input.board[0]!=='blank'||input.board[48]!=='blank'||input.board.filter(x=>x==='lucky').length!==16||input.board.filter(x=>x==='trap').length!==16)return null;
  if(!Number.isInteger(input.lastRoll)||input.lastRoll<0||input.lastRoll>6)return null;
  if(input.phase==='setup'&&input.players.some(p=>p.step!==0))return null;
  if(input.phase==='won'&&input.players[input.turn].step!==48)return null;
  if(input.phase!=='won'&&input.players.some(p=>p.step===48))return null;
  if(input.phase==='task'){
   const p=input.pending;if(!p||!['collision','lucky','trap'].includes(p.type)||![0,1].includes(p.executor)||typeof p.task!=='string'||!p.task.trim()||p.task.length>160||typeof p.themeName!=='string'||p.themeName.length>24)return null;
  }else if(input.pending!==null)return null;
  const game=copy(input);game.history=Array.isArray(input.history)?input.history.filter(x=>typeof x==='string').map(x=>x.slice(0,160)).slice(-5):[];return game;
 }
 function start(game){if(game.phase!=='setup')throw Error('这一局已经开始。');const next=copy(game);next.turn=rules.rollDice()%2;next.phase='roll';return next}
 function roll(game){
  if(game.phase!=='roll')throw Error('请先处理当前任务。');
  const next=copy(game),i=next.turn,other=1-i,dice=rules.rollDice();next.lastRoll=dice;next.players[i].step=rules.calculateNewPosition(next.players[i].step,dice);
  const at=next.players[i].step;next.history.push(`成员${i+1}掷出 ${dice} 点，来到第 ${at} 格。`);next.history=next.history.slice(-5);
  if(at===48){next.phase='won';return next}
  const type=at!==0&&at===next.players[other].step?'collision':next.board[at];
  if(type==='lucky'||type==='trap'||type==='collision'){
   const executor=type==='trap'?i:other,source=type==='trap'?other:i,theme=next.themes.find(t=>t.id===next.players[source].themeId);
   next.pending={type,executor,themeName:theme.name,task:''};
   // Draw the whole deck uniformly, including decks with more than six cards.
   const pool=new Uint32Array(1);if(root.crypto?.getRandomValues){const limit=2**32-(2**32%theme.tasks.length);do{root.crypto.getRandomValues(pool)}while(pool[0]>=limit);next.pending.task=theme.tasks[pool[0]%theme.tasks.length]}else next.pending.task=theme.tasks[Math.floor(Math.random()*theme.tasks.length)];
   next.phase='task';
  }else next.turn=other;
  return next;
 }
 function resolve(game,skip=false){if(game.phase!=='task')throw Error('当前没有待完成的任务。');const next=copy(game);next.history.push(`成员${next.pending.executor+1}${skip?'跳过了':'完成了'}「${next.pending.themeName}」任务。`);next.history=next.history.slice(-5);next.pending=null;next.turn=1-next.turn;next.phase='roll';return next}
 function saveTheme(game,theme){const next=copy(game),index=next.themes.findIndex(t=>t.id===theme.id);if(index<0)next.themes.push(copy(theme));else next.themes[index]=copy(theme);if(!validThemes(next.themes))throw Error('主题最多 20 个；名称限 24 字，每个主题需 1–80 条任务，每条最多 160 字。');return next}
 function removeTheme(game,id){if(game.themes.length===1)throw Error('至少保留一个任务主题。');if(game.phase!=='setup'&&game.players.some(p=>p.themeId===id))throw Error('这个主题正在本局使用，结束本局后再删除。');const next=copy(game);next.themes=next.themes.filter(t=>t.id!==id);for(const p of next.players)if(p.themeId===id)p.themeId=next.themes[0].id;return next}
 root.LittleDaysLudoCore={fresh,normalize,start,roll,resolve,saveTheme,removeTheme,path:rules.generateSpiralPath};
})(globalThis);
