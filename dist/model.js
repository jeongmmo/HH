// Code, display name, group, unit, row-7 notation, precision, search terms.
// A lowercase b prefix denotes the D sheet. Other codes refer to DailyRate.
const fields = [
  ["IO", "KOSPI", "주식", "pt", "한국_KOSPI", 2, "코스피"],
  ["IM", "S&P 500", "주식", "pt", "미국_SP500", 2, "에스앤피 SPX"],
  ["IN", "NASDAQ", "주식", "pt", "미국_NASDAQ", 2, "나스닥"],
  ["IL", "MSCI ACWI", "주식", "pt", "MSCI_ACWI", 2, "세계 주식"],
  ["V", "달러/원", "외환", "원", "USDKRW", 2, "USDKRW 원달러 중간값"],
  ["W", "달러 인덱스", "외환", "pt", "DXY", 2, "DXY 달러지수"],
  ["X", "달러/엔", "외환", "엔", "USDJPY", 2, "USDJPY 엔달러"],
  ["AA", "유로/달러", "외환", "달러", "USDEUR", 3, "EURUSD"],
  ["Z", "달러/위안", "외환", "위안", "USDCNY", 3, "USDCNY"],
  ["Y", "100엔/원", "외환", "원", "KRWJPY", 2, "JPYKRW 엔원"],
  ["AB", "유로/원", "외환", "원", "EURKRW", 2, "EURKRW"],
  ["AD", "호주달러/달러", "외환", "달러", "AUDUSD", 3, "AUDUSD"],
  ["AC", "호주달러/원", "외환", "원", "AUDKRW", 2, "AUDKRW"],
  ["bBF", "파운드/달러", "외환", "달러", "파운드달러", 4, "GBPUSD"],
  ["bBG", "달러/캐나다달러", "외환", "CAD", "달러캐나다달러", 4, "USDCAD"],
  ["IJ", "VIX", "변동성", "pt", "VIX", 2, "미국 변동성"],
  ["IK", "MOVE", "변동성", "pt", "미국_MOVE", 2, "미국 채권 변동성"],
  ["II", "VKOSPI", "변동성", "pt", "VKOSPI", 2, "한국 변동성"],
  ["bGG", "WTI 선물", "원자재", "$/배럴", "WTI유가", 2, "원유 유가 CL1"],
  ["bGI", "S&P GSCI", "원자재", "pt", "원자재지수", 2, "원자재지수"],
  ["Q", "한국 기준금리", "금리", "%", "한국_기준금리", 2, "BOK"],
  ["AT", "미국 정책금리", "금리", "%", "FFR", 2, "FFR"],
  ["AU", "일본 정책금리", "금리", "%", "BOJ_PR", 2, "BOJ"],
  ["BP", "유로존 MRO", "금리", "%", "ECB_MRO", 2, "ECB"],
  ["BY", "영국 정책금리", "금리", "%", "GB_PR", 2, "BOE"],
  ["BG", "호주 정책금리", "금리", "%", "AUD_PR", 2, "RBA"],
  ["E", "국고채 1년", "금리", "%", "한국_1y", 2, "KTB 한국 1Y"],
  ["G", "국고채 2년", "금리", "%", "한국_2y", 2, "KTB 한국 2Y"],
  ["I", "국고채 3년", "금리", "%", "한국_3y", 2, "KTB 한국 3Y"],
  ["K", "국고채 5년", "금리", "%", "한국_5y", 2, "KTB 한국 5Y"],
  ["L", "국고채 7년", "금리", "%", "한국_7y", 2, "KTB 한국 7Y"],
  ["M", "국고채 10년", "금리", "%", "한국_10y", 2, "KTB 한국 10Y"],
  ["O", "국고채 20년", "금리", "%", "한국_20y", 2, "KTB 한국 20Y"],
  ["P", "국고채 30년", "금리", "%", "한국_30y", 2, "KTB 한국 30Y"],
  ["AG", "미국채 1년", "금리", "%", "UST1y", 2, "UST 미국 국채 1Y"],
  ["AH", "미국채 2년", "금리", "%", "UST2y", 2, "UST 미국 국채 2Y"],
  ["AI", "미국채 3년", "금리", "%", "UST3y", 2, "UST 미국 국채 3Y"],
  ["AJ", "미국채 5년", "금리", "%", "UST5y", 2, "UST 미국 국채 5Y"],
  ["AK", "미국채 7년", "금리", "%", "UST7y", 2, "UST 미국 국채 7Y"],
  ["AL", "미국채 10년", "금리", "%", "UST10y", 2, "UST 미국 국채 10Y"],
  ["AM", "미국채 20년", "금리", "%", "UST20y", 2, "UST 미국 국채 20Y"],
  ["AN", "미국채 30년", "금리", "%", "UST30y", 2, "UST 미국 국채 30Y"],
  ["AV", "일본국채 1년", "금리", "%", "JPY1y", 2, "JGB 1Y"],
  ["AW", "일본국채 2년", "금리", "%", "JPY2y", 2, "JGB 2Y"],
  ["AX", "일본국채 3년", "금리", "%", "JPY3y", 2, "JGB 3Y"],
  ["AZ", "일본국채 5년", "금리", "%", "JPY5y", 2, "JGB 5Y"],
  ["BA", "일본국채 7년", "금리", "%", "JPY7y", 2, "JGB 7Y"],
  ["BB", "일본국채 10년", "금리", "%", "JPY10y", 2, "JGB 10Y"],
  ["BD", "일본국채 20년", "금리", "%", "JPY20y", 2, "JGB 20Y"],
  ["BE", "일본국채 30년", "금리", "%", "JPY30y", 2, "JGB 30Y"],
  ["BQ", "독일국채 1년", "금리", "%", "GER1y", 2, "Bund GER 1Y"],
  ["BR", "독일국채 2년", "금리", "%", "GER2y", 2, "Bund GER 2Y"],
  ["BS", "독일국채 3년", "금리", "%", "GER3y", 2, "Bund GER 3Y"],
  ["BT", "독일국채 5년", "금리", "%", "GER5y", 2, "Bund GER 5Y"],
  ["BU", "독일국채 7년", "금리", "%", "GER7y", 2, "Bund GER 7Y"],
  ["BV", "독일국채 10년", "금리", "%", "GER10y", 2, "Bund GER 10Y"],
  ["BW", "독일국채 20년", "금리", "%", "GER20y", 2, "Bund GER 20Y"],
  ["BX", "독일국채 30년", "금리", "%", "GER30y", 2, "Bund GER 30Y"],
  ["BZ", "영국국채 1년", "금리", "%", "GB1y", 2, "Gilt 1Y"],
  ["CA", "영국국채 2년", "금리", "%", "GB2y", 2, "Gilt 2Y"],
  ["CB", "영국국채 3년", "금리", "%", "GB3y", 2, "Gilt 3Y"],
  ["CC", "영국국채 5년", "금리", "%", "GB5y", 2, "Gilt 5Y"],
  ["CD", "영국국채 7년", "금리", "%", "GB7y", 2, "Gilt 7Y"],
  ["CE", "영국국채 10년", "금리", "%", "GB10y", 2, "Gilt 10Y"],
  ["CF", "영국국채 20년", "금리", "%", "GB20y", 2, "Gilt 20Y"],
  ["CG", "영국국채 30년", "금리", "%", "GB30y", 2, "Gilt 30Y"],
  ["BH", "호주국채 1년", "금리", "%", "AUD1y", 2, "ACGB 1Y"],
  ["BI", "호주국채 2년", "금리", "%", "AUD2y", 2, "ACGB 2Y"],
  ["BJ", "호주국채 3년", "금리", "%", "AUD3y", 2, "ACGB 3Y"],
  ["BK", "호주국채 5년", "금리", "%", "AUD5y", 2, "ACGB 5Y"],
  ["BL", "호주국채 7년", "금리", "%", "AUD7y", 2, "ACGB 7Y"],
  ["BM", "호주국채 10년", "금리", "%", "AUD10y", 2, "ACGB 10Y"],
  ["BN", "호주국채 20년", "금리", "%", "AUD20y", 2, "ACGB 20Y"],
  ["BO", "호주국채 30년", "금리", "%", "AUD30y", 2, "ACGB 30Y"],
  ["B", "통안채 3개월", "금리", "%", "한국_3m", 2, ""],
  ["C", "통안채 6개월", "금리", "%", "한국_6m", 2, ""],
  ["D", "통안채 9개월", "금리", "%", "한국_9m", 2, ""],
  ["AE", "미국채 3개월", "금리", "%", "UST3m", 2, ""],
  ["AF", "미국채 6개월", "금리", "%", "UST6m", 2, ""],
  ["CH", "CD AAA 3개월", "금리", "%", "CD_AAA_3m", 2, ""],
  ["CI", "CP A1 3개월", "금리", "%", "CP_A1_3m", 2, ""],
  ["KY", "KIS 종합 YTM", "금리", "%", "KIS채권종합", 2, ""],
  ["bCN", "KOFR", "금리", "%", "한국_KOFR_지표금리_1d", 3, ""],
  ["bBS", "SOFR", "금리", "%", "미국_SOFR_지표금리_1d", 3, ""],
  ["bBT", "미국 TIPS 5년", "금리", "%", "미국_TIPS_5y", 3, ""],
  ["bBU", "미국 TIPS 10년", "금리", "%", "미국_TIPS_10y", 3, ""],
  ["HQ", "한국 BEI 10년", "금리", "%", "KTB_BEI10y", 2, ""],
  ["HR", "미국 BEI 10년", "금리", "%", "UST_BEI10y", 2, ""],
  ["HS", "일본 BEI 10년", "금리", "%", "JGB_BEI10y", 2, ""],
  ["HU", "독일 BEI 10년", "금리", "%", "GER_BEI10y", 2, ""],
  ["HT", "호주 BEI 10년", "금리", "%", "AUD_BEI10y", 2, ""],
  ["AP", "미국 IG OAS", "크레딧", "bp", "US_IG_SP", 2, ""],
  ["AR", "미국 HY OAS", "크레딧", "bp", "US_HY_SP", 2, ""],
  ["AO", "미국 IG YTM", "크레딧", "%", "US_IG_YTM", 2, ""],
  ["AQ", "미국 HY YTM", "크레딧", "%", "US_HY_YTM", 2, ""],
  ["CV", "공사채 AAA 3년", "크레딧", "%", "Public_AAA_3y", 2, ""],
  ["DF", "산금채 AAA 3년", "크레딧", "%", "KDB_AAA_3y", 2, ""],
  ["DP", "은행채 AAA 3년", "크레딧", "%", "Bank_AAA_3y", 2, ""],
  ["DZ", "카드채 AA+ 3년", "크레딧", "%", "Card_AA_plus_3y", 2, ""],
  ["EN", "캐피탈채 AA− 3년", "크레딧", "%", "capital_AA_minus_3y", 2, ""],
  ["FP", "회사채 AAA 3년", "크레딧", "%", "Corp_AAA_3y", 2, ""],
  ["FY", "회사채 AA+ 3년", "크레딧", "%", "Corp_AA_plus_3y", 2, ""],
  ["GH", "회사채 AA0 3년", "크레딧", "%", "Corp_AA_zero_3y", 2, ""],
  ["GQ", "회사채 AA− 3년", "크레딧", "%", "Corp_AA_minus_3y", 2, ""],
  ["GZ", "회사채 A+ 3년", "크레딧", "%", "Corp_A_plus_3y", 2, ""],
  ["GM", "회사채 AA− 1년", "크레딧", "%", "Corp_AA_minus_1y", 2, ""],
  ["GS", "회사채 AA− 5년", "크레딧", "%", "Corp_AA_minus_5y", 2, ""],
  ["GU", "회사채 AA− 10년", "크레딧", "%", "Corp_AA_minus_10y", 2, ""],
  ["bFK", "한국 CDS 5년", "크레딧", "bp", "한국_CDS_5년물", 3, ""],
  ["bFL", "일본 CDS 5년", "크레딧", "bp", "일본_CDS_5년물", 3, ""],
  ["bFM", "중국 CDS 5년", "크레딧", "bp", "중국_CDS_5년물", 3, ""],
  ["bFO", "영국 CDS 5년", "크레딧", "bp", "영국_CDS_5년물", 3, ""],
  ["bFP", "독일 CDS 5년", "크레딧", "bp", "독일_CDS_5년물", 3, ""],
  ["bFQ", "프랑스 CDS 5년", "크레딧", "bp", "프랑스_CDS_5년물", 3, ""],
  ["KW", "KIS 채권종합 TR", "채권지수", "pt", "KIS채권종합", 2, "총수익"],
  ["LA", "KIS 국고채종합 TR", "채권지수", "pt", "KIS국고채종합", 2, "총수익"],
  ["LM", "KIS 국고채 2–3년 TR", "채권지수", "pt", "KIS국고채2Y3Y", 2, "총수익"],
  ["LQ", "KIS 국고채 3–5년 TR", "채권지수", "pt", "KIS국고채3Y5Y", 2, "총수익"],
  ["LU", "KIS 국고채 5–10년 TR", "채권지수", "pt", "KIS국고채5Y10Y", 2, "총수익"],
  ["LY", "KIS 국고채 10년 이상 TR", "채권지수", "pt", "KIS국고채10Y이상", 2, "총수익"],
  ["MC", "KIS 회사채 AA TR", "채권지수", "pt", "KIS회사채AA종합", 2, "총수익"],
  ["bFW", "S&P 500 TR", "주식", "pt", "미국_S&P500_TR", 2, "총수익"],
  ["bFX", "KOSPI TR", "주식", "pt", "한국_KOSPI_TR", 2, "총수익"],
  ["bGA", "ACWI TR", "주식", "pt", "ACWI_TR", 2, "총수익"],
  ["bGC", "글로벌 종합 비헤지 TR", "채권지수", "pt", "Globa_Bond_Unhedged", 2, "총수익"],
  ["bGD", "글로벌 종합 헤지 TR", "채권지수", "pt", "Globa_Bond_Hedged", 2, "총수익"],
  ["bP", "한국 IRS 1Y1Y", "스왑", "%", "한국_IRS_1y1y", 3, ""],
  ["bV", "한국 IRS 5Y5Y", "스왑", "%", "한국_IRS_5y5y", 3, ""],
  ["bB", "미국 IRS 1Y1Y", "스왑", "%", "미국_IRS_1y1y", 3, ""],
  ["bI", "미국 IRS 5Y5Y", "스왑", "%", "미국_IRS_5y5y", 3, ""],
  ["bAC", "일본 IRS 1Y1Y", "스왑", "%", "일본_IRS_1y1y", 3, ""],
  ["bAI", "일본 IRS 5Y5Y", "스왑", "%", "일본_IRS_5y5y", 3, ""],
  ["bAO", "유로 IRS 1Y1Y", "스왑", "%", "유로_IRS_1y1y", 3, ""],
  ["bAU", "유로 IRS 5Y5Y", "스왑", "%", "유로_IRS_5y5y", 3, ""],
  ["R", "달러/원 스왑 1M", "스왑", "%", "SMB_USDKRW_1M", 2, ""],
  ["T", "달러/원 스왑 3M", "스왑", "%", "SMB_USDKRW_3M", 2, ""],
  ["U", "달러/원 스왑 6M", "스왑", "%", "SMB_USDKRW_6M", 2, ""],
];
const pairs = {
  "M-I":"한국 10년−3년", "M-G":"한국 10년−2년", "P-M":"한국 30년−10년",
  "I-Q":"국고 3년−기준금리", "AL-AH":"미국 10년−2년", "AL-AE":"미국 10년−3개월",
  "AN-AL":"미국 30년−10년", "AL-M":"미국−한국 10년", "AH-G":"미국−한국 2년",
  "BB-AW":"일본 10년−2년", "BV-BR":"독일 10년−2년", "CI-CH":"CP−CD 3개월",
  "CV-I":"공사채 AAA 스프레드 3년", "DP-I":"은행채 AAA 스프레드 3년",
  "DZ-I":"카드채 AA+ 스프레드 3년", "EN-I":"캐피탈 AA− 스프레드 3년",
  "FP-I":"회사채 AAA 스프레드 3년", "GQ-I":"회사채 AA− 스프레드 3년",
  "GZ-I":"회사채 A+ 스프레드 3년", "AT-Q":"미국−한국 정책금리",
};
export const names = ['data_info.xlsx','data_bb.xlsx'];
export const sheets = ['DailyRate','D'];
export const expected = [{},{}];
export const meta = {};
for(const [id,name,group,unit,key,dp,alias] of fields) {
  const file=+id.startsWith('b'), col=id.slice(file);
  expected[file][col]=key;
  meta[id]={id,name,group,unit,key,dp,alias,file,col};
}
for(const [id,name] of Object.entries(pairs)){
  const [a,b]=id.split('-');
  meta[id]={id,name,group:'스프레드',unit:'bp',dp:1,file:0,key:meta[a].name+' − '+meta[b].name,alias:'금리차 spread',pair:[a,b]};
}
export const ids = Object.keys(meta);
export const major = 'I M AH AL BB BV M-I AL-AH V X W AA IO IM IN IJ IK GQ-I AP AR bFK bGG bGI'.split(' ');
export const curves = {
  한국:'E G I K L M O P', 미국:'AG AH AI AJ AK AL AM AN', 일본:'AV AW AX AZ BA BB BD BE',
  독일:'BQ BR BS BT BU BV BW BX', 영국:'BZ CA CB CC CD CE CF CG', 호주:'BH BI BJ BK BL BM BN BO'
};
export const terms=[1,2,3,5,7,10,20,30];
export const isRate=id=>['%','bp'].includes(meta[id].unit);
export function delta(id,value,base){
  if(!Number.isFinite(value)||!Number.isFinite(base)) return null;
  if(meta[id].unit==='%')return +(100*(value-base)).toFixed(8);
  if(meta[id].unit==='bp')return +(value-base).toFixed(8);
  return base>0 ? (value/base-1)*100 : null;
}
export function validValue(id,day,v){
  if(!Number.isFinite(v))return false;
  if(meta[id].group==='외환' && v<=0)return false;
  if(['O','P','bP','bV'].includes(id) && v===0)return false;
  // Isolated input anomalies, without replacing them with interpolations.
  if(id==='Z' && day==='2008-05-30' && v>50)return false;
  if(id==='AB' && day==='2005-04-29' && v>10000)return false;
  return true;
}
export function buildIndex(books){
  if(!books[0]?.dates?.length)throw Error('data_info.xlsx의 DailyRate 시트가 필요합니다.');
  const series={};
  for(const id of ids){
    const {file,col,pair}=meta[id];
    if(!books[file])continue;
    const {dates,columns}=books[file];
    let values=columns[col];
    if(pair){
      const [a,b]=pair;
      values=columns[a].map((v,k)=>{
        const w=columns[b][k],date=dates[k];
        return validValue(a,date,v)&&validValue(b,date,w) ? +(100*(v-w)).toFixed(7) : null;
      });
    }
    if(!Array.isArray(values)||values.length!==dates.length)throw Error('입력 데이터의 길이가 일치하지 않습니다.');
    const days=[], nums=[];
    for(let k=0;k<dates.length;k++)if(validValue(id,dates[k],values[k])){days.push(dates[k]);nums.push(values[k]);}
    series[id]={days,nums};
  }
  return series;
}
// Ascending ISO dates. Return -1 if even the first observation is in the future.
export function at(days,date){
  let l=0,r=days.length;
  while(l<r){const mid=(l+r)>>1; if(days[mid]<=date)l=mid+1;else r=mid;}
  return l-1;
}
export function snapshot(series,date){
  const out={};
  for(const id of Object.keys(series)){
    const {days,nums}=series[id],k=at(days,date),v=nums[k],t=days[k];
    const row={id,k,t,v};
    for(const d of [1,5,21,63,252])row[d]=delta(id,v,nums[k-d]);
    row.ytd=t ? delta(id,v,nums[at(days,(Number(t.slice(0,4))-1)+'-12-31')]) : null;
    out[id]=row;
  }
  return out;
}
// Align levels BEFORE converting to changes, so all returns use identical start/end dates.
export function align(series,keys,start,end){
  const [id,...rest]=keys, {days,nums}=series[id], data=[], dates=[];
  const upper=at(days,end);
  for(let i=Math.max(0,at(days,start));i<=upper;i++){
    const day=days[i]; if(day<start)continue;
    const row=[nums[i]];
    for(const other of rest){
      const s=series[other],k=at(s.days,day);
      if(s.days[k]!==day)break;
      row.push(s.nums[k]);
    }
    if(row.length===keys.length){dates.push(day);data.push(row);}
  }
  return {dates,data};
}
export function pearson(a,b){
  if(a.length<2||a.length!==b.length)return null;
  const mean=x=>x.reduce((p,c)=>p+c,0)/x.length;
  const ma=mean(a),mb=mean(b);
  let aa=0,bb=0,ab=0;
  for(let i=0;i<a.length;i++){
    const x=a[i]-ma,y=b[i]-mb;
    aa+=x*x;bb+=y*y;ab+=x*y;
  }
  return aa&&bb?Math.max(-1,Math.min(1,ab/Math.sqrt(aa*bb))):null;
}
export function corr(series,keys,date,n){
  const a=align(series,keys,'',date), rows=[];
  for(let i=a.data.length-1;i>0 && rows.length<n;i--){
    const d=keys.map((id,j)=>delta(id,a.data[i][j],a.data[i-1][j]));
    if(d.every(Number.isFinite))rows.push({from:a.dates[i-1],to:a.dates[i],d});
  }
  const changes=keys.map((id,j)=>rows.map(r=>r.d[j]));
  return {start:rows.at(-1)?.from,end:rows[0]?.to,n:rows.length,matrix:changes.map(x=>changes.map(y=>pearson(x,y)))};
}

// Never replace the current dataset until the complete new selection has passed validation.
export function prepareData(incoming,previous=[],retainBB=false){
  const bb=incoming[1]??(retainBB?previous?.[1]:null);
  const books=bb?[incoming[0],bb]:[incoming[0]];
  const index=buildIndex(books);
  const required=['IO','IM','V','I','AL'];
  if(bb)required.push('bGG');
  for(const id of required){
    if(!index[id]?.days.length)throw Error(names[meta[id].file]+'에 '+meta[id].name+' 값이 없습니다. 엑셀에서 계산한 뒤 저장하세요.');
  }
  return {books,index};
}
export function availableSelection(index,selected,fallback,min=1){
  const keep=id=>Object.hasOwn(index,id);
  const current=selected.filter(keep);
  return current.length>=min?current:fallback.filter(keep);
}
