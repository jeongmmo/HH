// Node.js 22+ / no third-party dependencies. Keep outputs outside public Git history.
import {readFile,writeFile,rename} from 'node:fs/promises';
import {resolve} from 'node:path';
import {loadFiles} from './dist/read.mjs';
import {names,buildIndex,snapshot,ids} from './dist/model.js';
const base=resolve(process.argv[2]||'input');
const files=await Promise.all(names.map(async n=>new File([await readFile(resolve(base,n))],n)));
const books=await loadFiles(files,i=>console.log('Reading',names[i]));
const idx=buildIndex(books), latest=books.map(b=>b.dates.at(-1)).sort().at(-1);
const snap=snapshot(idx,latest);
if(['IO','IM','V','I','AL','bGG'].some(id=>snap[id].v==null)) throw Error('Missing one or more core indicators.');
for(const [i,b] of books.entries())console.log(names[i],b.dates.length,b.dates[0],b.dates.at(-1));
console.log(ids.length,'indicators');
await writeFile('dist/markets.json.tmp',JSON.stringify(books));
await rename('dist/markets.json.tmp','dist/markets.json');
