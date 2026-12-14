import {sheets,expected} from './model.js';
import {readWorkbook} from './xlsx-reader.js';
export async function loadFiles(files, progress=()=>{}){
  const books=[];
  for(let i=0;i<2;i++){
    progress(i);
    const book=await readWorkbook(files[i],sheets[i],expected[i]);
    if(!book.dates.length) throw Error(sheets[i]+' 시트에 일별 관측값이 없습니다.');
    books.push(book);
  }
  return books;
}
