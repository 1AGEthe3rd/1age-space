import {readFile,writeFile} from 'node:fs/promises';
import {fetchRegionalTrees,addRegionalTrees} from '../hq1/portland/regional-trees.mjs';
const [input,output]=process.argv.slice(2);if(!input||!output)throw Error('Usage: node scripts/export-neighborhood-vegetation.mjs INPUT_JSON OUTPUT_JSON');
const data=addRegionalTrees(JSON.parse(await readFile(input,'utf8')),await fetchRegionalTrees());
await writeFile(output,JSON.stringify(data)+'\n',{flag:'wx'});
console.log(JSON.stringify({summary:data.summary,forms:data.vegetation.trees.reduce((a,t)=>(a[t.form]=(a[t.form]??0)+1,a),{})},null,2));
