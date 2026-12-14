import {pickerMarkup,setupPicker} from './picker.js?v=3';
import {names,sheets,meta,ids as catalog,major,curves,terms,isRate,delta,prepareData,availableSelection,at,snapshot,align,corr} from './model.js?v=3';
import {$,$$,dateLabel as dl,fmt,signed,tone,icon,colors,flag,spark,saveCSV} from './ui.js?v=2';
import {draw} from './charts.js';

const app=$('#app'),modal=$('#modal');
const routes={overview:'금융시장 대시보드',rates:'금리 분석',correlation:'상관관계',favorites:'관심 지표'};
const getRoute=()=>Object.hasOwn(routes,location.hash.slice(1))?location.hash.slice(1):'overview';
const groups=['주요','금리','외환','크레딧','주식','변동성','원자재','스프레드','스왑','채권지수','전체'];
const periods=['1M','3M','6M','1Y','3Y','전체'];
const def=['IO','IM','V'], rateDef=['I','M','AL'];
const primaryCount=catalog.filter(id=>meta[id].file===0).length;
let ids=[],books,series,rows,last,first,day,source='엑셀',worker,noticeTimer;
let page=getRoute(),filter='주요',order='',dir=1,query='',selection='detail',dialogKind='';
let chosen=def.slice(),rateKeys=rateDef.slice(),period='6M',mode='base',rateMode='raw',wide='',curveLag=0;
const defaultCorr=['I','AL','V','W','IO','IM','IJ','bGG'];
let countries=['한국','미국','일본','독일'],corrN=63,corrKeys=defaultCorr.slice(),customCorr=false;
let favorites=[];
try {favorites=[...new Set(JSON.parse(localStorage.getItem('hh-favs')||'[]').filter(k=>catalog.includes(k)))];}catch{}
let view,curve,correlation,detailId,detailPeriod='1Y',hiddenKeys=new Set();
const act=(action,label,cls='',extra='')=>`<button class="${cls}" data-act="${action}" ${extra}>${label}</button>`;
const ico=(action,k,title,extra='')=>act(action,icon(k), 'icon-btn', `title="${title}" aria-label="${title}" ${extra}`);
const badge=(color,name)=>`<span class="legend-item"><i class="lineKey" style="background:${color}"></i>${name}</span>`;
const keys=()=>page==='rates'?rateKeys:chosen;
const activeMode=()=>page==='rates'?rateMode:mode;
function setMode(v){if(page==='rates')rateMode=v;else mode=v;}
function setKeys(list){if(page==='rates')rateKeys=list;else chosen=list;hiddenKeys.clear();}
const isFav=id=>favorites.includes(id);
const available=id=>Object.hasOwn(series,id);
const star=id=>act('star',icon('star',17),'icon-btn star'+(isFav(id)?' saved':''),`data-id="${id}" aria-label="${meta[id].name} 관심 지표 ${isFav(id)?'해제':'추가'}" aria-pressed="${isFav(id)}"`);
const du=id=>isRate(id)?'bp':'%';
const digits=id=>meta[id].unit==='bp'&&meta[id].dp===3?3:isRate(id)&&meta[id].dp<3?0:2;
const unit=id=>meta[id].unit;
function change(id,n,triangle=false){
  return n==null?'—':`<span class="${tone(n,digits(id))}">${triangle&&tone(n,digits(id))!=='flat'?'<small>'+(n>0?'▲':'▼')+'</small>':''}${triangle?fmt(Math.abs(n),digits(id)):signed(n,digits(id))}${du(id)}</span>`;
}
function warn(t){
  const el=$('#toast');el.innerText=t;el.classList.add('show');clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>el.classList.remove('show'),3000);
}
function matches(id,s){
  const m=meta[id], clean=x=>x.toLowerCase().replaceAll('−','-').replace(/[\s/_&]/g,'');
  return clean([m.name,m.group,m.alias,m.key].join(' ')).includes(clean(s));
}
function startDate(end,p){
  if(p==='전체')return first;
  const d=new Date(end),k=d.getUTCDate();d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth()-parseInt(p)*(p.endsWith('Y')?12:1));
  const e=new Date(d);e.setUTCMonth(e.getUTCMonth()+1);e.setUTCDate(0);
  d.setUTCDate(Math.min(k,e.getUTCDate()));return d.toISOString().slice(0,10);
}
const periodBar=(p,action)=>`<div class="period">${periods.map(k=>act(action,k,k===p?'active':'',`data-p="${k}" aria-pressed="${p===k}"`)).join('')}</div>`;
const select=(val,options,id,title)=>`<label class="select"><select id="${id}" aria-label="${title}">${options.map(([key,text])=>`<option value="${key}" ${val==key?'selected':''}>${text}</option>`).join('')}</select>${icon('down',14)}</label>`;
const canvas=(id,label)=>`<div class="chart" tabindex="0" role="group" id="${id}" aria-label="${label}. 좌우 방향키로 관측값 확인"></div>`;
const expand=id=>ico('wide',wide===id?'close':'expand',wide===id?'확대 닫기':'차트 확대',`data-id="${id}"`);
function top(){
  return `<div class="heading"><h1>${routes[page]}</h1><div class="actions">
    ${day!==last?ico('latest','reset','최신 기준일로 복귀'):''}
    <label class="date">${icon('calendar',17)}<span>${dl(day)}</span>${icon('down',15)}<input type="date" id="asof" min="${first}" max="${last}" value="${day}" aria-label="기준일"></label>
    ${act('export',icon('download',17)+'<span>CSV 다운로드</span>','primary','aria-label="CSV 다운로드"')}</div></div>`;
}
function cards(){
  const cardIds=page==='rates'?['Q','I','M','M-I','AL-AH']:['IO','IM','V','I','AL'];
  return `<div class="cards">${cardIds.map(id=>{
    const {v,k,t,1:n}=rows[id],m=meta[id],s=series[id],list=s.nums.slice(Math.max(k-41,0),k+1);
    const flags=id==='V'?flag('us')+flag('kr'):flag(['IM','AL','AL-AH'].includes(id)?'us':'kr');
    const color={rise:'#ed4054',fall:'#2572ec',flat:'#8994a4'}[tone(n,digits(id))];
    return act('detail',`<span class="kicker"><span class="flags">${flags}</span>${m.name}</span>
    <span class="value">${fmt(v,m.dp)}${isRate(id)&&v!=null?'<em>'+m.unit+'</em>':''}</span>
    <span class="movement">${change(id,n,true)}${t&&t!==day?'<small>'+dl(t).slice(5)+'</small>':''}</span><span class="mini">${spark(list,'k'+id,color)}</span>`,'kpi panel',`data-id="${id}" title="${m.name} · ${dl(t)} · 직전 관측 대비 · 최근 42개 관측값"`);
  }).join('')}</div>`;
}
function timeView(){
  const all=keys(), list=all.filter(k=>!hiddenKeys.has(k));
  const unitSet=new Set(list.map(unit));
  if(activeMode()==='raw' && unitSet.size>1)setMode('base');
  const a=align(series,list,startDate(day,period),day);
  const base=activeMode()==='base',bad=base&&a.data[0]?.some(v=>v<=0);
  const currentUnit=base?'지수':unit(list[0]);
  const lines=list.map((id,i)=>({
    name:meta[id].name,color:colors[all.indexOf(id)],dp:base?2:meta[id].dp,
    values:bad?[]:a.data.map(row=>base?100*row[i]/a.data[0][i]:row[i])
  }));
  view={labels:a.dates,lines,base,tags:true,unit:currentUnit};
  const modeText=unitSet.size>1?'<span class="fixed-base">시작값 100</span>':select(activeMode(),[['base','시작값 100'],...(unitSet.size===1?[['raw','실제값 ('+unit(list[0])+')']]:[])],'mode','표시 방식');
  return `<section class="panel graphic ${wide==='series'?'wide':''}" id="series-panel">
    <div class="ghead"><div class="inline"><h2>${page==='rates'?'금리 추이':'주요 지표 비교'}</h2>${act('compare',icon('plus',15)+'지표','add')}</div>
    <div class="inline ranges">${periodBar(period,'period')}${expand('series')}</div></div>
    <div class="linebar"><div class="legend">${all.map((id,j)=>act('toggleLine',badge(colors[j],meta[id].name),hiddenKeys.has(id)?'muted':'',`data-id="${id}" aria-pressed="${!hiddenKeys.has(id)}"`)).join('')}</div>${modeText}</div>
    ${bad?'<div class="empty chart">시작값이 0 이하입니다. 같은 단위의 지표를 선택하고 실제값으로 확인하세요.</div>':canvas('history','시계열 비교')}
    ${a.dates.length&&a.dates.at(-1)!==day?'<p class="plotnote">공통 관측 종료일 '+dl(a.dates.at(-1))+'</p>':''}
  </section>`;
}
function yieldView(){
  const labels=terms.map(t=>t+'Y');
  const lines=countries.map(name=>{
    const list=curves[name].split(' ');
    const values=list.map(id=>{
      const s=series[id], k=at(s.days,day);
      if(s.days[k]!==day)return null;
      return curveLag?delta(id,s.nums[k],s.nums[k-curveLag]):s.nums[k];
    });
    const index=Object.keys(curves).indexOf(name);
    return {name,color:[colors[0],colors[1],colors[2],colors[3],colors[4],colors[5]][index],values,dp:curveLag?0:2};
  });
  curve={labels,lines,curve:true,unit:curveLag?'bp':'%'};
  return `<section class="panel graphic ${wide==='curve'?'wide':''}" id="curve-panel">
    <div class="ghead"><h2>국채 수익률 곡선</h2><div class="inline">
    ${select(curveLag,[[0,'금리 수준'],[1,'1일 변화'],[5,'5일 변화'],[21,'21일 변화']],'curveLag','곡선 비교')}${expand('curve')}</div></div>
    <div class="linebar"><div class="legend">${lines.map(l=>badge(l.color,l.name)).join('')}</div>${ico('countries','settings','표시 국가 설정')}</div>
    ${canvas('yields','국가별 만기 수익률 곡선')}
    ${curveLag?'<p class="plotnote">단위 bp · 각 만기별 '+curveLag+'관측 전 대비</p>':''}
    </section>`;
}
function ordered(){
  let selected=page==='favorites'?favorites.slice():filter==='주요'?(page==='rates'?'I M P AH AL AN M-I AL-AH AL-M I-Q GQ-I DP-I'.split(' '):major.slice()):ids.filter(id=>filter==='전체'||meta[id].group===filter);
  selected=selected.filter(id=>available(id)&&matches(id,query));
  if(order)selected.sort((a,b)=>{
    const value=id=>order==='name'?meta[id].name:rows[id][order];
    const x=value(a),y=value(b);
    return x==null||y==null?Number(x==null)-Number(y==null):dir*(typeof x==='string'?x.localeCompare(y,'ko'):x-y);
  });
  return selected;
}
function table(){
  let opts=page==='rates'?['주요','금리','스프레드','크레딧','스왑','채권지수']:groups;
  opts=opts.filter(g=>g==='주요'||g==='전체'||ids.some(id=>meta[id].group===g));
  return `<section class="panel table-panel">
    <div class="tabs"><h2>${page==='favorites'?'내 관심 지표':'시장 지표'}</h2>
    ${page==='favorites'?act('watch',icon('plus',15)+'관심 지표 추가','add'):`<div class="filters">${opts.map(v=>act('filter',v,filter===v?'active':'',`data-g="${v}" aria-pressed="${v===filter}"`)).join('')}</div>`}
    <label class="subsearch">${icon('search',16)}<input type="search" id="query" placeholder="목록 검색" aria-label="목록 검색"></label>
    </div><div id="grid"></div>
    ${page==='favorites'&&favorites.some(id=>!available(id))?'<div class="note">data_bb 전용 관심 지표는 해당 파일을 불러오면 다시 표시됩니다.</div>':''}
    <div class="note">1일·5일·21일은 각 지표의 유효 관측 횟수 기준입니다. 금리와 스프레드 변화는 bp, 그 외는 %로 표시합니다.</div>
  </section>`;
}
function renderTable(){
  const grid=$('#grid');if(!grid)return;
  const list=ordered();
  const hd=(k,v)=>`<th>${act('sort',v+(order===k?'<span>'+(dir<0?'▾':'▴')+'</span>':icon('sort',14)),order===k?'sorted':'',`data-k="${k}"`)}</th>`;
  grid.innerHTML=`<div class="scroller"><table><thead><tr>${hd('name','지표명')}${hd('v','최근값')}${hd('1','1일')}${hd('5','5일')}${hd('21','21일')}${hd('ytd','연초 이후')}<th>3개월 추이</th>${hd('t','관측일')}</tr></thead>
    <tbody>${list.map(id=>{
      const m=meta[id],r=rows[id],s=series[id],k=r.k;
      const pts=s.nums.slice(Math.max(0,at(s.days,startDate(r.t||day,'3M'))+1),k+1);
      return `<tr data-id="${id}"><td><div class="cellname">${star(id)}${act('detail',m.name,'plain',`data-id="${id}"`)}</div></td>
      <td><strong>${fmt(r.v,m.dp)}</strong> <em>${m.unit}</em></td>
      ${[1,5,21,'ytd'].map(j=>`<td title="${dl(s.days[j==='ytd'&&r.t?at(s.days,(+r.t.slice(0,4)-1)+'-12-31'):k-j])} 대비">${change(id,r[j])}</td>`).join('')}
      <td><div class="smallspark">${spark(pts,'r'+id,pts.at(-1)>=pts[0]?'#ec4b5c':'#3578e8')}</div></td>
      <td class="obs ${r.t!==day?'stale':''}">${dl(r.t)}</td></tr>`;
    }).join('')}</tbody></table></div>${list.length?'':`<div class="empty">${page==='favorites'&&!favorites.some(available)?'별표를 누르면 관심 지표가 여기에 표시됩니다.':'목록에서 일치하는 지표를 찾지 못했습니다.'}${act('search','전체 지표 검색','secondary')}</div>`}`;
}
function matrix(){
  const c=correlation=corr(series,corrKeys,day,corrN);
  const color=n=>!Number.isFinite(n)?'#f2f4f6':`rgba(${n>0?'225,59,80':'32,94,227'},${.035+.90*Math.abs(n)})`;
  const title=id=>meta[id].name;
  return `<section class="panel matrix"><div class="ghead"><h2>일별 변화의 상관계수</h2><div class="inline">${act('corrEdit',icon('settings',16)+'지표 선택','add')}${select(corrN,[21,63,126,252,504].map(n=>[n,n+'개 관측']),'corrN','관측 수')}</div></div>
    <p>${dl(c.start)} – ${dl(c.end)} · 공통 변화 ${c.n}개</p>
    ${c.n<2?'<div class="empty">공통 관측값이 부족합니다. 기간이나 비교 지표를 변경하세요.</div>':`<div class="scroller"><table class="heat"><thead><tr><th></th>${corrKeys.map(k=>'<th>'+title(k)+'</th>').join('')}</tr></thead>
    <tbody>${c.matrix.map((row,i)=>`<tr><th>${title(corrKeys[i])}</th>${row.map((v,j)=>`<td title="${title(corrKeys[i])} · ${title(corrKeys[j])}" style="background:${i===j?'#e9edf4':color(v)};color:${i!==j&&Math.abs(v)>.57?'#fff':'#1d2d44'}">${fmt(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`}
    <div class="scale">−1<i></i>+1</div><p>선택 지표의 공통 관측일을 먼저 맞춘 뒤, 금리·스프레드는 bp 변화, 그 외는 등락률로 피어슨 상관계수를 계산합니다. 변화가 없거나 표본이 부족하면 —로 표시합니다. 시장별 마감 시각은 다를 수 있습니다.</p>
  </section>`;
}
function plot(){
  draw($('#history'),view||{});draw($('#yields'),curve||{});
  if($('#detailPlot'))detailChart();
}
function render(){
  if(!series)return;
  $$('nav a').forEach(a=>{if(a.hash==='#'+page)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});
  document.body.classList.toggle('locked',!!wide);
  app.innerHTML=top()+(page==='correlation'?matrix():page==='favorites'?table():cards()+`<div class="graphs">${timeView()}${yieldView()}</div>`+table())+
    `<footer><span>HH Markets</span>${act('about',icon('info',15)+'자료 및 산출 기준','plain')}<span>${ids.length}개 지표 · data_info ${dl(last)}${books[1]?` · data_bb ${dl(books[1].dates.at(-1))}`:""}</span></footer>`;
  if($('#query'))$('#query').value=query;
  renderTable();plot();
}
function setDay(d){
  // A holiday in the primary calendar resolves to the preceding valid observation.
  if(!d||d<first||d>last){warn('조회 가능한 기간은 '+dl(first)+' – '+dl(last)+'입니다.');render();return;}
  day=books[0].dates[at(books[0].dates,d)];
  if(d!==day)warn('관측일이 있는 '+dl(day)+' 기준으로 표시합니다.');
  rows=snapshot(series,day);render();
}
function useData(data,retainBB){
  const next=prepareData(data,books,retainBB);
  books=next.books;series=next.index;ids=Object.keys(series);
  chosen=availableSelection(series,chosen,def);
  rateKeys=availableSelection(series,rateKeys,rateDef);
  corrKeys=availableSelection(series,customCorr?corrKeys:defaultCorr,defaultCorr,2);
  hiddenKeys.clear();
  if(!['주요','전체'].includes(filter)&&!ids.some(id=>meta[id].group===filter))filter='주요';
  query='';
  document.body.classList.remove('unloaded');
  $('.dataBtn').innerHTML=icon('db')+'<span>데이터</span>';
  $('.dataBtn').setAttribute('aria-label','데이터 관리');
  first=data[0].dates[0];last=data[0].dates.at(-1);
  setDay(last);
}

function dialog(title,body,kind=''){
  dialogKind=kind;modal.className=kind;
  modal.innerHTML=`<div class="modal-head"><h2 id="dialog-title">${title}</h2>${ico('close','close','닫기')}</div>${body}`;
  if(!modal.open)modal.showModal();
}
function about(){
  dialog(books?'데이터 관리':'자료 및 산출 기준',`<div class="content">
    ${books?`<h3>${source} 데이터 · ${ids.length}개 지표</h3>${books.map((b,i)=>`<div class="source"><b>${names[i]} <small>${sheets[i]}</small></b><span>${dl(b.dates[0])} – ${dl(b.dates.at(-1))}</span></div>`).join('')}
    <p>엑셀에 저장된 일별 관측값입니다. 실시간 시세나 Drive의 수정 사항은 자동으로 반영되지 않습니다.</p>`:''}
    ${books?pickerMarkup(books[1]?dl(books[1].dates.at(-1)):""):'<h3>엑셀 파일 준비</h3><p>data_info.xlsx의 DailyRate 시트만으로 열 수 있습니다. WTI·CDS·선도 IRS 등은 data_bb.xlsx의 D 시트를 추가하면 표시됩니다. 각 시트 7행의 지표명과 열 순서를 유지하고, 10행부터 A열의 날짜를 오름차순으로 저장하세요. 엑셀에서 계산한 수식의 결과값이 필요합니다.</p>'}
    <details ${books?'':'open'}><summary>자료 및 산출 기준</summary>
    <p>기준일은 DailyRate의 날짜입니다. 지표별로 기준일 이하의 마지막 유효값을 사용하며 표에 실제 관측일을 표시합니다. 장기 휴장·공표 시차와 원본에 반복 기재된 값은 구분할 수 없습니다. 비어 있는 날짜를 임의로 채우지 않습니다.</p>
    <p>카드는 직전 유효 관측 대비 변화와 최근 42개 관측을 보여 줍니다. 연초 이후 변화는 마지막 관측연도의 전년 말 최종값 대비입니다. 금리는 % 단위의 차이에 100을 곱하고, bp 단위 스프레드는 그대로 차감합니다. 그 외는 단순 등락률이며 이전 값이 0 이하면 표시하지 않습니다.</p>
    <p>국내 신용 스프레드는 같은 날 동일 만기 국고채 금리를 차감합니다. 스프레드별 차감 순서는 상세 화면에서 볼 수 있습니다. 달러/원은 중간값, 유로/달러는 원장의 USDEUR 열을 호가 수준에 맞춰 표시합니다.</p>
    <p>비교 차트는 공통 관측일만 사용합니다. 시작값 100은 첫 공통일의 각 값을 100으로 환산한 수준입니다. 가로축은 관측 순서이며, 곡선은 만기별 등간격입니다. 수익률 곡선은 기준일에 없는 만기를 비웁니다.</p>
    <p>오류·비숫자, 0 이하 환율, 국고 20·30년 및 한국 선도 IRS의 0을 제외합니다. 원장의 단위 이상으로 의심되는 달러/위안 2008.05.30 및 유로/원 2005.04.29의 극단값도 제외했습니다. 원본은 변경하지 않습니다.</p></details>
    </div>`,'info');
  if(books)setupPicker(modal,importData,true);
}
function importData(files,progress,retainBB){
  return new Promise((resolve,reject)=>{
    function stop(){worker?.terminate();worker=null;}
    const fail=message=>{stop();reject(Error(message));};
    worker=new Worker(new URL('./import-worker.js?v=3',import.meta.url),{type:'module'});
    worker.onmessage=({data})=>{
      if(data.error)return fail(data.error);
      if(!data.books){progress(data.i);return;}
      try{
        stop();useData(data.books,retainBB);
        if(retainBB)warn('data_info 갱신 완료 · data_bb는 '+dl(books[1].dates.at(-1))+'까지 유지됩니다.');
        if(modal.open)modal.close();
        window.scrollTo(0,0);
        resolve();
      }catch(e){fail(e.message);}
    };
    worker.onerror=()=>fail('이 브라우저에서 파일을 읽지 못했습니다. 최신 브라우저에서 다시 시도해 주세요.');
    worker.postMessage(files);
  });
}
function rangeOf(id){
  const s=series[id],end=rows[id].k+1,start=at(s.days,startDate(day,detailPeriod));
  const k=start>=0&&s.days[start]===startDate(day,detailPeriod)?start:start+1;
  return {dates:s.days.slice(k,end),values:s.nums.slice(k,end)};
}
function detailChart(){
  const id=detailId,a=rangeOf(id),m=meta[id];
  draw($('#detailPlot'),{labels:a.dates,lines:[{name:m.name,values:a.values,color:colors[0],dp:m.dp}],unit:m.unit,tags:true});
}
function detail(id){
  detailId=id;
  const r=rows[id],m=meta[id],s=series[id];
  dialog(m.name,`<div class="content"><div class="quote">
    <strong>${fmt(r.v,m.dp)} <em>${m.unit}</em></strong>${change(id,r[1])}${star(id)}
    </div><p>${dl(r.t)} 기준 · 직전 관측일 ${dl(s.days[r.k-1])}</p>
    <div class="numbers">${[[5,'5일'],[21,'21일'],[63,'63일'],['ytd','연초 이후']].map(([d,l])=>`<div>${l}<b>${change(id,r[d])}</b></div>`).join('')}</div>
    <div class="dbar">${periodBar(detailPeriod,'detailPeriod')}${ico('csvDetail','download','표시 기간 시계열 CSV')}</div>
    ${canvas('detailPlot',m.name)}
    <p>${names[m.file]} · ${sheets[m.file]} · ${m.pair?m.key:m.col+'열 / '+m.key}${id==='V'?' · 중간값':''}</p>
    <div class="end">${act('csvDetail','시계열 CSV','secondary')}${act('place','차트에서 보기','primary',`data-id="${id}"`)}</div></div>`,'detail');
  detailChart();
}
let pending=[],maxPicked=5;
function choose(action){
  selection=action;
  const title={search:'지표 검색',compare:'비교 지표 설정',corrEdit:'상관관계 지표 설정',countries:'표시 국가 선택',watch:'관심 지표 설정'}[action];
  pending=({compare:keys(),corrEdit:corrKeys,countries,watch:favorites.filter(available)}[action]||[]).slice();
  maxPicked={compare:5,corrEdit:10,countries:6,watch:ids.length}[action]||1;
  const editable=action!=='search';
  dialog(title,`<div class="content">${action!=='countries'?`<label class="find">${icon('search')}<input id="find" placeholder="지표명 또는 티커 검색" type="search" aria-label="전체 지표 검색"></label>`:''}
    ${editable?'<div id="picks"></div>':''}<div id="choices"></div>
    ${editable?`<div class="end"><span id="count"></span>${act('apply','적용','primary')}</div>`:''}</div>`,'picker');
  results();$('#find')?.focus();
}
function results(){
  const term=$('#find')?.value||'', edit=selection!=='search',isCountry=selection==='countries';
  const list=isCountry?Object.keys(curves):[...new Set([...pending,...favorites,...major,...ids])].filter(id=>available(id)&&matches(id,term));
  const name=id=>isCountry?id:meta[id].name;
  if(edit){
    $('#picks').innerHTML=pending.map(id=>act('pick',name(id)+icon('close',13),'chip',`data-id="${id}"`)).join('');
    $('#count').textContent=pending.length+' / '+maxPicked+' 선택';
  }
  const scroll=$('#choices').scrollTop;
  $('#choices').innerHTML=list.map(id=>{
    const chosen=pending.includes(id),m=meta[id];
    return act(edit?'pick':'detail',`${edit?`<span class="check">${chosen?icon('check',14):''}</span>`:''}<b>${name(id)}</b>${isCountry?'':`<small>${m.group}</small><span>${fmt(rows[id].v,m.dp)} ${m.unit}</span>`}`,'option'+(chosen?' checked':''),`data-id="${id}"`);
  }).join('')||'<div class="empty">일치하는 지표가 없습니다.</div>';
  $('#choices').scrollTop=scroll;
}
function remember(){
  try{localStorage.setItem('hh-favs',JSON.stringify(favorites));}catch{warn('관심 지표가 현재 창에서만 유지됩니다.');}
}
function apply(){
  if(!pending.length&&selection!=='watch')return warn('한 개 이상 선택하세요.');
  if(selection==='corrEdit'&&pending.length<2)return warn('두 개 이상 선택하세요.');
  if(selection==='compare'){
    setKeys(pending);
    const same=new Set(pending.map(unit)).size===1;
    if(!same)setMode('base');else if(pending.length===1||pending.every(isRate))setMode('raw');
  }
  if(selection==='countries')countries=pending;
  if(selection==='corrEdit'){corrKeys=pending;customCorr=true;}
  if(selection==='watch'){favorites=[...pending,...favorites.filter(id=>!available(id))];remember();}
  modal.close();render();
}
function csv(type){
  let content=[],filename='HH_'+day;
  if(type==='csvDetail'){
    const id=detailId,m=meta[id],a=rangeOf(id);
    if(!a.dates.length)return warn('내보낼 관측값이 없습니다.');
    content=[['관측일',m.name+' ('+m.unit+')'],...a.dates.map((d,i)=>[d,a.values[i]])];filename+='_'+id+'_'+detailPeriod;
  }else if(type==='seriesCSV'){
    if(view.labels.length<2||!view.lines[0]?.values.length)return warn('공통 관측값이 부족합니다.');
    content=[['관측일',...view.lines.map(l=>l.name+' ('+view.unit+')')],...view.labels.map((d,i)=>[d,...view.lines.map(l=>l.values[i])])];filename+='_chart';
  }else if(type==='curveCSV'){
    content=[['만기',...curve.lines.map(l=>l.name+' ('+curve.unit+')')],...curve.labels.map((d,i)=>[d,...curve.lines.map(l=>l.values[i])])];filename+='_curve_'+curveLag;
  }else if(page==='correlation'){
    const c=correlation;
    if(c.n<2)return warn('공통 관측값이 부족합니다.');
    const labels=corrKeys.map(k=>meta[k].name);
    content=[['표본 시작',c.start,'종료',c.end,'관측 수',c.n],['피어슨 상관계수',...labels],...c.matrix.map((r,i)=>[labels[i],...r])];filename+='_correlation';
  }else{
    const list=type==='allCSV'?ids:ordered();
    if(!list.length)return warn('내보낼 지표가 없습니다.');
    content=[['조회 기준일','지표명','분류','관측일','최근값','단위','변화 단위','1일','5일','21일','연초 이후','출처','원장 표기 또는 산식'],...list.map(id=>{
      const r=rows[id],m=meta[id];return [day,m.name,m.group,r.t,r.v,m.unit,du(id),r[1],r[5],r[21],r.ytd,names[m.file],m.key];
    })];filename+=type==='allCSV'?'_all':'_table';
  }
  saveCSV(filename,content);if(type!=='csvDetail')modal.close();
}
function exportMenu(){
  if(page==='correlation')return csv('matrix');
  dialog('CSV 다운로드',`<div class="content exports">${act('tableCSV',icon('download')+'현재 목록 · '+ordered().length+'개')+act('allCSV',icon('download')+'전체 지표 · '+ids.length+'개')+(page==='favorites'?'':act('seriesCSV',icon('download')+'비교 차트 · '+period)+act('curveCSV',icon('download')+'국채 수익률 곡선'))}</div>`);
}
document.addEventListener('click',e=>{
  if(e.target===modal){const r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close();return;}
  const el=e.target.closest('[data-act]');
  if(!el){const tr=e.target.closest('tr[data-id]');if(tr)detail(tr.dataset.id);return;}
  const {act:a,id,p,g,k}=el.dataset;
  if(a==='close')return modal.close();
  if(a==='about'||!series&&a==='search'){if(!worker)about();return;}

  if(!series)return;
  if(a==='latest')return setDay(last);
  if(a==='export')return exportMenu();
  if(a.endsWith('CSV')||a==='csvDetail')return csv(a);
  if(a==='star'){
    favorites=isFav(id)?favorites.filter(x=>x!==id):[...favorites,id];remember();
    if(dialogKind==='detail'&&modal.open)el.outerHTML=star(id);
    renderTable();return;
  }
  if(a==='detail'){detailPeriod='1Y';return detail(id);}
  if(a==='detailPeriod'){detailPeriod=p;return detail(detailId);}
  if(a==='place'){
    modal.close();wide='';
    if(!['rates','overview'].includes(page)){page='overview';location.hash='overview';filter='주요';query='';}
    setKeys([id]);setMode('raw');period=detailPeriod;render();$('#series-panel').scrollIntoView({block:'center'});return;
  }
  if(['compare','search','countries','corrEdit','watch'].includes(a))return choose(a);
  if(a==='pick'){
    if(pending.includes(id))pending=pending.filter(x=>x!==id);
    else if(pending.length>=maxPicked){$('#count').textContent='최대 '+maxPicked+'개까지 선택할 수 있습니다.';return;}
    else pending.push(id);
    return results();
  }
  if(a==='apply')return apply();
  if(a==='period')period=p;
  if(a==='wide')wide=wide?'':id;
  if(a==='toggleLine'){
    if(hiddenKeys.has(id))hiddenKeys.delete(id);
    else if(keys().length-hiddenKeys.size>1)hiddenKeys.add(id);
    else return warn('한 개 이상의 지표를 표시해야 합니다.');
  }
  if(a==='filter'){
    filter=g;order='';query='';$('#query').value='';
    $$('.filters button').forEach(b=>{b.classList.toggle('active',b===el);b.setAttribute('aria-pressed',String(b===el));});
    el.scrollIntoView({block:'nearest',inline:'nearest'});return renderTable();
  }
  if(a==='sort'){dir=order===k?-dir:k==='name'?1:-1;order=k;return renderTable();}
  render();
});
document.addEventListener('change',e=>{
  const {id,value}=e.target;
  if(id==='asof')return setDay(value);
  if(id==='curveLag')curveLag=+value;
  else if(id==='mode')setMode(value);
  else if(id==='corrN')corrN=+value;
  else return;
  render();
});
document.addEventListener('input',e=>{
  if(e.target.id==='find'){results();$('#choices').scrollTop=0;}
  if(e.target.id==='query'){query=e.target.value;renderTable();}
});
modal.addEventListener('close',()=>{worker?.terminate();worker=null;dialogKind='';modal.replaceChildren();});
window.addEventListener('keydown',e=>{
  if(modal.open||!series)return;
  if(e.key==='Escape'&&wide){wide='';render();}
  if(e.key==='/'&&!e.ctrlKey&&!e.metaKey&&!['INPUT','SELECT'].includes(e.target.tagName)){e.preventDefault();choose('search');}
});
window.addEventListener('hashchange',()=>{
  page=getRoute();wide='';filter='주요';query='';order='';hiddenKeys.clear();modal.close();render();window.scrollTo(0,0);
});
let frame;
window.addEventListener('resize',()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(plot);});
$$('[data-icon]').forEach(el=>el.outerHTML=icon(el.dataset.icon));
function start(){
  app.innerHTML=`<div class="welcome">
    <div class="welcome-head">
      <h1>금융시장 대시보드</h1>
      <p>data_info.xlsx 하나로 ${primaryCount}개 지표와 6개국 국채 수익률 곡선을 비교하세요.</p>
    </div>
    <div class="panel entry">${pickerMarkup()}</div>
  </div>`;
  setupPicker(app,importData);
}
window.addEventListener('dragover',e=>{if(e.dataTransfer.types.includes('Files'))e.preventDefault();});
window.addEventListener('drop',e=>{if(e.dataTransfer.types.includes('Files'))e.preventDefault();});
start();
