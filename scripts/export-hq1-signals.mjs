import {writeFile} from 'node:fs/promises';
import {fetchSignalInventory} from '../hq1/portland/signal-inventory.mjs';
const d=await fetchSignalInventory();await writeFile(process.argv[2],JSON.stringify(d)+'\n',{flag:'wx'});console.log(JSON.stringify(d.summary,null,2));