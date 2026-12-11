import {corridorJoins} from '../hq1/portland/corridor-joins.mjs';
import {continuityAudit,excludedGradeAudit} from '../hq1/portland/corridor-continuity-audit.mjs';
import {mkdir,writeFile} from 'node:fs/promises';import {dirname} from 'node:path';import {acquireCorridor} from '../hq1/portland/mlk-corridor-data.mjs';
const out=process.argv[2];if(!out)throw Error('Output path required');
const data=await acquireCorridor(),network=corridorJoins(data.roads),audit=continuityAudit(data.roads,network),gradeAudit=excludedGradeAudit(data.roads,network);
await mkdir(dirname(out),{recursive:true});await writeFile(out,JSON.stringify({...data,continuityAudit:audit,gradeAudit}));
console.log(JSON.stringify({network:{matchedJunctions:network.joins.length,networkMlkComponents:network.networkMlkComponents.map(ids=>ids.length),discordantNodes:network.unresolved,missingRoadIds:network.missing},continuityAudit:{components:audit.components,endpoints:audit.endpoints.length,excluded:audit.excluded,candidateRadius:audit.candidateRadius,candidateCount:audit.candidates.length,nearestCandidates:audit.candidates.slice(0,20),status:audit.status},gradeAudit,summary:data.summary,sources:data.sources,bounds:data.bounds,unresolved:data.unresolved.slice(0,10)},null,2));
