import { names, sheets, ids, meta } from './model.js?v=3';
import { icon } from './ui.js';

export function assignFiles(selected, incoming, slot){
  const next=selected.slice();
  if(!incoming.length)return next;
  if(incoming.length>2)throw Error('엑셀 파일 두 개만 선택하세요.');
  if(incoming.some(f=>!f.name.toLowerCase().endsWith('.xlsx')))throw Error('확장자가 .xlsx인 파일만 선택하세요.');
  if(incoming.some(f=>!f.size||f.size>96*1024**2))throw Error('빈 파일이거나 파일 크기가 96MB를 초과합니다.');
  const used=new Set(),other=[];
  for(const file of incoming){
    const found=/data[_ -]?(info|bb)/i.exec(file.name);
    const i=found?(found[1].toLowerCase()==='info'?0:1):incoming.length===1?slot:undefined;
    if(i===undefined){other.push(file);continue;}
    if(used.has(i))throw Error('서로 다른 두 종류의 원장을 선택하세요.');
    used.add(i);next[i]=file;
  }
  for(const file of other){
    let i=next.findIndex((f,j)=>!f&&!used.has(j));
    if(i<0)i=[0,1].find(j=>!used.has(j));
    next[i]=file;used.add(i);
  }
  return next;
}

export function canLoad(files){return !!files?.[0];}
const countInfo=ids.filter(id=>meta[id].file===0).length;
export function pickerMarkup(bbDate=''){
  return `<section class="picker-form">
    <input hidden type="file" accept=".xlsx" multiple data-files>
    <input hidden type="file" accept=".xlsx" data-single>
    <button type="button" class="droparea" aria-label="엑셀 파일 선택">
      <svg width="54" height="46" viewBox="0 0 54 46" fill="none" aria-hidden="true">
        <path d="M4 10a5 5 0 0 1 5-5h13l6 6h17a5 5 0 0 1 5 5v20a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5Z" fill="#98b8ff"/>
        <rect x="10" y="14" width="34" height="22" rx="2" fill="white"/>
        <path d="M2 22a4 4 0 0 1 4-5h42a4 4 0 0 1 4 5l-3 16a5 5 0 0 1-5 4H10a5 5 0 0 1-5-4Z" fill="#386af2"/>
        <path d="M27 24v11m-5.5-5.5h11" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/>
      </svg>
      <strong>data_info.xlsx를 여기에 끌어놓으세요</strong>
      <span class="choose-btn">파일 선택</span>
    </button>
    <div class="files">${names.map((n,i)=>`<div class="file-row">
      <span class="file-art"><svg width="24" height="26" viewBox="0 0 24 26" fill="none" aria-hidden="true"><rect x="6" y="2" width="17" height="22" rx="3" fill="#28a575"/><path d="M12 7h11M12 12h11M12 17h11M17 3v20" stroke="#93d9bb"/><rect y="6" width="15" height="15" rx="2.5" fill="#087549"/><path d="M5 10l5 7m-5 0 5-7" stroke="white" stroke-width="1.9"/></svg></span>
      <div class="file-meta"><div><b></b><small class="role ${i?'optional':''}">${i?'선택':'필수'}</small></div><span></span></div>
      <button class="slot secondary" type="button" data-slot="${i}" aria-label="${n} 선택"></button>
      <button class="remove-file icon-btn" type="button" data-remove="${i}" aria-label="${n} 선택 해제">${icon('close',16)}</button>
    </div>`).join('')}</div>
    ${bbDate?`<label class="retain"><input type="checkbox" data-retain checked><span>기존 data_bb 유지 <small>최종 관측일 ${bbDate}</small></span></label>`:''}
    <div class="file-state" role="status"></div>
    <button type="button" class="launch primary" disabled>대시보드 열기</button>
    <p class="security">${icon('lock',15)}파일은 서버로 전송되지 않으며 새로고침하면 초기화됩니다.</p>
  </section>`;
}

export function setupPicker(container,onReady,active=false){
  const el=container.querySelector('.picker-form'),multi=el.querySelector('[data-files]'),
    single=el.querySelector('[data-single]'),drop=el.querySelector('.droparea'),
    state=el.querySelector('.file-state'),submit=el.querySelector('.launch');
  const retain=el.querySelector('[data-retain]');
  let chosen=[null,null],busy=false,slot;
  function display(){
    el.querySelectorAll('button').forEach(b=>b.disabled=busy);
    el.querySelectorAll('.file-row').forEach((row,i)=>{
      const f=chosen[i];
      row.querySelector('b').textContent=f?.name||names[i];
      row.querySelector('span.file-art').classList.toggle('ready',!!f);
      row.querySelector('.file-meta span').textContent=sheets[i]+' 시트 · '+(i?'WTI, CDS 등 '+(ids.length-countInfo)+'개 추가':'기본 지표 '+countInfo+'개')+(f?' · '+(f.size/1048576).toFixed(2)+' MB':'');
      row.querySelector('.slot').textContent=f?'변경':i?'추가':'파일 선택';
      row.querySelector('.remove-file').hidden=!f;
    });
    if(retain){
      retain.closest('label').hidden=!!chosen[1];
      retain.disabled=busy||!!chosen[1];
    }
    submit.disabled=busy||!canLoad(chosen);
    submit.textContent=busy?'데이터 확인 중…':active?'새 파일 적용':'대시보드 열기';
  }
  function add(list,i){
    if(busy)return;
    try{
      chosen=assignFiles(chosen,Array.from(list),i);
      state.classList.remove('problem');
      state.textContent=chosen[1]&&!chosen[0]?'data_info.xlsx도 선택하세요.':'';
      display();
    }catch(e){state.classList.add('problem');state.textContent=e.message;}
  }
  drop.onclick=()=>multi.click();
  multi.onchange=()=>{add(multi.files);multi.value='';};
  single.onchange=()=>{add(single.files,slot);single.value='';};
  el.querySelectorAll('[data-slot]').forEach(b=>b.onclick=()=>{slot=+b.dataset.slot;single.click();});
  el.querySelectorAll('[data-remove]').forEach(b=>b.onclick=()=>{
    chosen[+b.dataset.remove]=null;state.textContent='';display();
  });
  el.ondragover=e=>{e.preventDefault();drop.classList.add('over');};
  el.ondragleave=e=>{if(!el.contains(e.relatedTarget))drop.classList.remove('over');};
  el.ondrop=e=>{e.preventDefault();drop.classList.remove('over');add(e.dataTransfer.files);};
  submit.onclick=async()=>{
    if(busy||!canLoad(chosen))return;
    busy=true;state.classList.remove('problem');display();
    try{
      await onReady(chosen,i=>{state.textContent=names[i]+' 파일을 읽고 있습니다.';},!!retain?.checked&&!chosen[1]);
    }catch(error){
      state.classList.add('problem');state.textContent=error.message;busy=false;display();
    }
  };
  display();
}
