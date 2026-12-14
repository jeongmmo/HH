import {loadFiles} from './read.mjs?v=3';
self.onmessage=async ({data})=>{
  try{
    const books=await loadFiles(data,i=>postMessage({i}));
    postMessage({books});
  }catch(e){postMessage({error:e.message});}
};
