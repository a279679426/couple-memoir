/* Civil-date calculations for exportable cards. Dates follow the site's Beijing calendar. */
(function(root){
 const DAY=86400000;
 function civil(value){if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))throw Error('请选择有效日期。');const n=Date.parse(value+'T00:00:00Z');if(!Number.isFinite(n)||new Date(n).toISOString().slice(0,10)!==value||value<'1900-01-01'||value>'2100-12-31')throw Error('日期需在 1900 至 2100 年之间。');return n/DAY}
 function atYear(date,year){const [,month,day]=date.split('-').map(Number),last=new Date(Date.UTC(year,month,0)).getUTCDate();return year+'-'+String(month).padStart(2,'0')+'-'+String(Math.min(day,last)).padStart(2,'0')}
 function duration(start,end){const a=civil(start),b=civil(end);if(a>b)throw Error('开始日期不能晚于制卡日期。');let years=Number(end.slice(0,4))-Number(start.slice(0,4));if(atYear(start,Number(start.slice(0,4))+years)>end)years--;const anniversary=atYear(start,Number(start.slice(0,4))+years);return{years,days:b-civil(anniversary),total:b-a}}
 function next(date,asOf,firstAnniversary=false){civil(date);civil(asOf);let y=Number(asOf.slice(0,4));if(date>asOf&&!firstAnniversary)return {date,days:civil(date)-civil(asOf),nth:null};if(firstAnniversary&&date>asOf)throw Error('在一起的日期不能晚于今天。');if(firstAnniversary)y=Math.max(y,Number(date.slice(0,4))+1);let target=atYear(date,y);if(target<asOf)target=atYear(date,++y);return {date:target,days:civil(target)-civil(asOf),nth:y-Number(date.slice(0,4))}}
 function short(value,label,max,optional=false){if(typeof value!=='string'||(!optional&&!value.trim())||Array.from(value.trim()).length>max)throw Error(label+'请填写'+(optional?'不超过':'1–')+max+'个字。');return value.trim()}
 function build(input){
  const asOf=input.asOf;civil(asOf);const names=[short(input.name1,'名字',15),short(input.name2,'名字',15)];
  if(!['together','anniversary'].includes(input.mode))throw Error('请选择卡片内容。');
  let romance=null,marriage=null;if(input.start)romance=duration(input.start,asOf);if(input.marriage)marriage=duration(input.marriage,asOf);
  const quote=short(input.quote||'','寄语',40,true);let count,label,origin,target='';
  if(input.mode==='together'){if(!input.start)throw Error('先填写在一起的日期，看看今天是相伴的第几天。');count=romance.total+1;label='今天是我们相伴的第';origin='始于 '+input.start;}
  else{const own=input.occasion==='start';const date=own?input.start:input.eventDate;if(!date)throw Error(own?'请填写在一起的日期。':'请选择要纪念的日期。');const title=own?'相恋纪念日':short(input.eventTitle,'纪念日名称',20);const upcoming=next(date,asOf,own);count=upcoming.days;target=upcoming.date;label=count===0?(own?'今天是第 '+upcoming.nth+' 个相恋纪念日':'今天是'+title):(own?'距离第 '+upcoming.nth+' 个相恋纪念日还有':'距离下一次'+title+'还有');origin=(own?'始于 ':'纪念日期 ')+date;}
  return {names,asOf,quote,mode:input.mode,theme:['night','mist','rose'].includes(input.theme)?input.theme:'night',label,count,origin,target,romance,marriage,brand:typeof input.brand==='string'?input.brand.slice(0,30):'两人之间'};
 }
 function wrap(text,measure,max){const lines=[];let line='';for(const char of Array.from(text)){if(char==='\n'){lines.push(line);line='';continue}if(line&&measure(line+char)>max){lines.push(line);line=char}else line+=char}if(line)lines.push(line);return lines}
 root.LittleDaysCardCore={civil,duration,next,build,wrap};
})(globalThis);
