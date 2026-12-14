import {fmt,dateLabel} from './ui.js';

const labelDate=(day,range)=>range>500?day.slice(2,7).replace('-','.') : day.slice(5).replace('-','.');
const path=(p)=>p.map(([x,y],i)=>(i?'L':'M')+x.toFixed(2)+','+y.toFixed(2)).join('');

// The y-domain is computed from all lines, including negative rates and inverted spreads.
function axis(vals, height, unit){
  const lo=Math.min(...vals), hi=Math.max(...vals);
  const span=hi-lo||Math.max(Math.abs(hi)*.04,unit==='%'?.08:1);
  const edge=span*(hi===lo?.5:.055);
  const target=(hi-lo+2*edge)/Math.max(4,Math.min(8,Math.round(height/43)));
  const power=10**Math.floor(Math.log10(target));
  const step=[1,1.5,2,2.5,3,4,5,6,8,10].map(n=>n*power).find(n=>n>=target)||10*power;
  const a=lo-edge,b=hi+edge;
  const ticks=[];
  for(let i=Math.ceil(a/step);i<=Math.floor(b/step);i++)ticks.push(i*step);
  let dp=0;
  while(dp<6&&Math.abs(step*10**dp-Math.round(step*10**dp))>1e-6)dp++;
  return {a,b,ticks,dp:Math.max(unit==='%'?1:0,dp)};
}
export function draw(host,{labels,lines,unit='',curve=false,tags=false,base=false}){
  if(!host)return;
  const w=host.clientWidth,h=host.clientHeight;
  if(w<10||h<10)return;
  const vals=lines.flatMap(l=>l.values.filter(Number.isFinite)),n=labels.length;
  if(n<2||!vals.length){
    host.innerHTML='<div class="empty">해당 기간에 겹치는 관측값이 부족합니다.</div>';return;
  }
  const {a,b,ticks,dp}=axis(vals,h-30,unit);
  const yText=t=>fmt(t,dp)+(unit==='%'?'%':'');
  const padL=Math.max(...ticks.map(t=>yText(t).length),3)*7+13;
  const padR=tags&&w>490?Math.max(52,...lines.map(l=>(fmt(l.values.at(-1),l.dp).length+2)*7.4))+5:curve?17:23;
  const padT=12,bot=h-32,plotW=w-padL-padR,plotH=bot-padT;
  const x=i=>padL+i*plotW/(n-1), y=num=>padT+(b-num)*plotH/(b-a);
  const stroke=(x1,y1,x2,y2,cls)=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="${cls}"/>`;
  const pieces=[];
  for(const tick of ticks){
    const yy=y(tick);
    pieces.push(stroke(padL,yy,w-padR,yy,'grid'),`<text x="${padL-11}" y="${yy+4}" text-anchor="end">${yText(tick)}</text>`);
  }
  if(base&&a<100&&b>100)pieces.push(stroke(padL,y(100),w-padR,y(100),'baseline'));
  if(!base&&a<0&&b>0)pieces.push(stroke(padL,y(0),w-padR,y(0),'baseline'));
  const steps=curve?n-1:Math.min(n-1,Math.max(2,Math.min(8,Math.floor(plotW/85))));
  const range=curve?0: (Date.parse(labels.at(-1))-Date.parse(labels[0]))/864e5;
  for(let i=0;i<=steps;i++){
    const k=Math.round(i*(n-1)/steps);
    const str=curve?labels[k]:labelDate(labels[k],range);
    pieces.push(`<text x="${x(k)}" y="${h-6}" text-anchor="middle">${str}</text>`);
  }
  const last=[];
  for(const [idx,line] of lines.entries()){
    const {color,values}=line;
    const pts=values.map((v,i)=>Number.isFinite(v)?[x(i),y(v)]:null);
    const segments=[];let piece=[];
    for(const p of pts){if(p)piece.push(p);else {if(piece.length)segments.push(piece);piece=[];}}
    if(piece.length)segments.push(piece);
    for(const s of segments){
      const d=path(s);
      if(!curve&&lines.length===1)pieces.push(`<defs><linearGradient id="area-${host.id}" x2="0" y2="1"><stop stop-color="${color}" stop-opacity=".15"/><stop offset="1" stop-color="${color}" stop-opacity=".005"/></linearGradient></defs><path d="${d}L${s.at(-1)[0]},${bot}H${s[0][0]}Z" fill="url(#area-${host.id})"/>`);
      pieces.push(`<path d="${d}" fill="none" stroke="${color}" stroke-width="${curve?2.5:2.15}" stroke-linecap="round" stroke-linejoin="round" ${line.dash?'stroke-dasharray="5 5"':''}/>`);
    }
    if(tags && w>490&&pts.at(-1))last.push({color,y:pts.at(-1)[1],txt:fmt(values.at(-1),line.dp)});
  }
  // Keep end labels readable when price paths converge.
  last.sort((u,v)=>u.y-v.y);
  last.forEach((item,i)=>item.pos=Math.max(item.y,i?last[i-1].pos+23:12));
  for(let i=last.length-1;i>=0;i--)last[i].pos=Math.min(last[i].pos,i===last.length-1?bot-5:last[i+1].pos-23);
  for(const item of last){
    const left=w-padR+6;
    pieces.push(`<path d="M${w-padR},${item.y}L${left+2},${item.pos}" stroke="${item.color}" opacity=".65"/><rect x="${left}" y="${item.pos-10}" width="${padR-6}" height="20" rx="5" fill="${item.color}"/><text x="${(left+w)/2}" y="${item.pos+4}" style="fill:white;font-size:12px;font-weight:600" text-anchor="middle">${item.txt}</text>`);
  }
  host.innerHTML=`<svg class="plot" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true">${pieces.join('')}<g class="hair"></g></svg><div class="tip" hidden></div>`;
  const tip=host.querySelector('.tip'),hair=host.querySelector('.hair');
  let k=n-1;
  const hide=()=>{hair.innerHTML='';tip.hidden=true;};
  function show(index){
    k=Math.min(n-1,Math.max(0,index));
    const xx=x(k);
    hair.innerHTML=stroke(xx,padT,xx,bot,'cross')+lines.map(l=>Number.isFinite(l.values[k])?`<circle cx="${xx}" cy="${y(l.values[k])}" r="4" fill="${l.color}" stroke="white" stroke-width="2"/>`:'').join('');
    tip.innerHTML='<b>'+(curve?labels[k].replace('Y','년'):dateLabel(labels[k]))+'</b>'+lines.map(l=>`<div><i class="dot" style="background:${l.color}"></i>${l.name}<strong>${Number.isFinite(l.values[k])?fmt(l.values[k],l.dp)+(unit==='지수'?'':unit):'—'}</strong></div>`).join('');
    tip.hidden=false;
    tip.style.left=Math.max(0,Math.min(w-tip.offsetWidth,xx+tip.offsetWidth+16>w?xx-tip.offsetWidth-12:xx+12))+'px';
    tip.style.top='5px';
  }
  host.onpointermove=e=>show(Math.round((e.clientX-host.getBoundingClientRect().left-padL)/plotW*(n-1)));
  host.onpointerdown=host.onpointermove; host.onpointerleave=hide;host.onblur=hide;
  host.onkeydown=e=>{
    if(e.key==='Escape')hide();
    if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();show(k+(e.key==='ArrowRight'?1:-1));}
  };
}
