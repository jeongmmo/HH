// Node.js 22+ / no third-party dependencies. Check the same local inputs as the browser.
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {loadFiles} from './dist/read.mjs';
import {names,prepareData} from './dist/model.js';
const base=resolve(process.argv[2]||'input');
const files=await Promise.all(names.map(async (name,i)=>{
  try{return new File([await readFile(resolve(base,name))],name);}
  catch(error){if(i===1&&error.code==='ENOENT')return null;throw error;}
}));
const {books,index}=prepareData(await loadFiles(files,i=>console.log('Reading',names[i])));
for(const [i,b] of books.entries())console.log(names[i],b.dates.length,b.dates[0],b.dates.at(-1));
console.log(Object.keys(index).length,'indicators');
