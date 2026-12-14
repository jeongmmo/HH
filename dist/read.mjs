import {sheets,expected} from './model.js?v=3';
import {readWorkbook} from './xlsx-reader.js';
export async function loadFiles(files, progress=()=>{}){
  if(!files?.[0])throw Error('data_info.xlsx를 선택하세요.');
  const books=[];
  for(let i=0;i<sheets.length;i++){
    if(!files[i])continue;
    progress(i);
    const book=await readWorkbook(files[i],sheets[i],expected[i]);
    if(!book.dates.length) throw Error(sheets[i]+' 시트에 일별 관측값이 없습니다.');
    books.push(book);
  }
  return books;
}
