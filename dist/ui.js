const icons={
  lock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2"/>',
  search:'<circle cx="10.5" cy="10.5" r="7.3"/><path d="m16 16 5 5"/>',
  db:'<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14a8 3 0 0 0 16 0V5M4 12a8 3 0 0 0 16 0"/>',
  calendar:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18"/>',
  down:'<path d="m6 9 6 6 6-6"/>',
  download:'<path d="M12 3v12m-5-5 5 5 5-5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/>',
  upload:'<path d="M12 15V3M7 8l5-5 5 5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/>',
  plus:'<path d="M5 12h14M12 5v14"/>',
  expand:'<path d="M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5"/>',
  close:'<path d="M6 6l12 12M6 18 18 6"/>',
  star:'<path d="m12 2.5 3 6.2 6.9 1-5 4.9 1.2 6.8-6.1-3.2-6.1 3.2 1.2-6.8-5-4.9 6.9-1z"/>',
  reset:'<path d="M4 10a8.4 8.4 0 1 1 .8 6M4 4v6h6"/>',
  info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-9v.3"/>',
  sort:'<path d="m8 9 4-4 4 4M8 15l4 4 4-4"/>',
  check:'<path d="m4 12 5 5L20 6"/>',
  settings:'<path d="M3 6h4m4 0h10M3 18h8m4 0h6M3 12h12m4 0h2"/><circle cx="9" cy="6" r="2"/><circle cx="17" cy="12" r="2"/><circle cx="13" cy="18" r="2"/>',
};
export const icon=(k,s=18)=>`<svg class="icon" aria-hidden="true" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${icons[k]}</svg>`;
export function flag(country){
  const us='<path d="M0 2h26M0 6h26M0 10h26M0 14h26M0 18h26M0 22h26M0 26h26" stroke="#db3548" stroke-width="2.2"/><path fill="#244990" d="M0 0h13v13H0z"/><path stroke="white" stroke-width="1.4" stroke-dasharray="1.3 2" d="M1 3.1h11M2.4 5.7h10M1 8.3h11M2.4 10.9h10"/>';
  const kr='<g transform="rotate(33.7 13 13)"><circle cx="13" cy="13" r="5.65" fill="#e4384a"/><path d="M7.35 13a2.825 2.825 0 0 0 5.65 0 2.825 2.825 0 0 1 5.65 0A5.65 5.65 0 0 1 7.35 13" fill="#1456a6"/><g stroke="#172335" stroke-width="1"><path d="M3.1 10v6m1.6-6v6m1.6-6v6"/><path stroke-dasharray="2.55 .9" d="M19.7 10v6m1.6-6v6m1.6-6v6"/><g transform="rotate(-67.4 13 13)"><path d="M3.1 10v6m3.2-6v6m15-6v6"/><path stroke-dasharray="2.55 .9" d="M4.7 10v6m15-6v6m3.2-6v6"/></g></g></g>';
  return `<svg aria-hidden="true" class="flag" viewBox="0 0 26 26">${country==='us'?us:kr}</svg>`;
}
export const $=s=>document.querySelector(s);
export const $$=s=>[...document.querySelectorAll(s)];
export const dateLabel=d=>d?.replaceAll('-','.')||'—';
const formatters={};
export function fmt(n,d=2){
  return !Number.isFinite(n)?'—':(formatters[d]??=new Intl.NumberFormat('en-US',{maximumFractionDigits:d,minimumFractionDigits:d})).format(Math.abs(n)<.5*10**-d?0:n);
}
export const tone=(n,d=2)=>!Number.isFinite(n)||Math.abs(n)<.5*10**-d?'flat':n>0?'rise':'fall';
export const signed=(n,d=2)=>Number.isFinite(n)?(n>0 && n>=.5*10**-d?'+':'')+fmt(n,d):'—';
export const colors=['#245cf1','#00a68c','#8756df','#e49a13','#d44878','#344b71','#078dbd','#87962a'];
export function spark(values,uid,color){
  if(values.length<2)return '';
  const hi=Math.max(...values),lo=Math.min(...values);
  const path=values.map((v,i)=>`${i?'L':'M'}${(i*110/(values.length-1)).toFixed(2)},${(hi===lo?22:39-(v-lo)/(hi-lo)*35).toFixed(2)}`).join('');
  return `<svg aria-hidden="true" viewBox="0 0 110 46" preserveAspectRatio="none"><defs><linearGradient id="s${uid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${color}" stop-opacity=".18"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></linearGradient></defs><path fill="url(#s${uid})" d="${path}V46H0Z"/><path fill="none" stroke="${color}" stroke-width="1.65" vector-effect="non-scaling-stroke" stroke-linecap="round" stroke-linejoin="round" d="${path}"/></svg>`;
}
export function saveCSV(filename, rows){
  const content=rows.map(row=>row.map(x=>'"'+String(x??'').replaceAll('"','""')+'"').join(',')).join('\r\n');
  const href=URL.createObjectURL(new Blob(['\ufeff',content],{type:'text/csv;charset=utf-8'}));
  const a=document.createElement('a');a.href=href;a.download=filename+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(href),5000);
}
