import { baseline, commercialLM, zones } from './layout.js';

const printedSport=[51,32,26,19];
const insetSport=[47,28,25,17];

export function mountL65SourceCounts(parent){
 const section=document.createElement('details');section.className='card';section.dataset.context='';
 section.innerHTML=`<summary>PDF counts and model takeoff</summary>
 <p class="muted">September 13, 2026 · page 2. The sources use different counting conventions. The inset lists Low Grid separately.</p>
 <div class="analysis-table"></div>
 <p class="muted">Page note: High L 43.5 LM · High T 66 LM · Low 8 LM · TG 6 units.</p>
 <p class="muted">Inset: Low Grid 10 in the LM column · TG 6 in the same column. The TG count is shown separately from the modeled commercial LM.</p>`;
 const table=document.createElement('table');section.querySelector('.analysis-table').append(table);
 const rows=[['Sport','Page note','Inset','Model LM'],...zones.map((zone,i)=>[zone,printedSport[i],insetSport[i],commercialLM(baseline,zone)]),
  ['Reported total',128,133,'—'],['Computed model total','—','—',zones.reduce((n,zone)=>n+commercialLM(baseline,zone),0)],
  ['TG rows','6 units','6',baseline.filter(r=>r.type==='TG 2.0'&&r.variant!=='brick').length]];
 rows.forEach((row,i)=>{
  const tr=table.insertRow();
  for(const value of row){
   const cell=document.createElement(i?'td':'th');if(!i)cell.scope='col';cell.textContent=value;tr.append(cell);
  }
 });
 parent.after(section);
}
