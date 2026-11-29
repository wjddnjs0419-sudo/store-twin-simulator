import { turnoverHeader,readTurnoverCsv } from './observed-turnover.js';
import { runningShoes } from './running-shoe-references.js';
import { arrivalCalibration } from './arrival-observations.js';
import { commercialLM,zones } from './layout.js';
import * as T from 'three';

const percentageSettings=new Set(['passThroughShare', 'entryOneShare', 'returnToEntranceShare', 'runningAisleShare', 'tgAttraction', 'discoveryChance', 'checkoutIntent', 'fittingChance']);

const shoeSource=record=>record.kind==='product'?runningShoes.find(shoe=>shoe.code===record.name):undefined;
const csvText=value=>'"'+String(value).replaceAll('"','""')+'"';
function downloadCsv(name,rows){
 const url=URL.createObjectURL(new Blob([rows.join('\n')],{type:'text/csv'}));
 const link=document.createElement('a');link.href=url;link.download=name;link.click();
 setTimeout(()=>URL.revokeObjectURL(url),1000);
}

export function mountAnalysis(panel,{scene,architecture,baseline,library,storeId,baselineName='PDF baseline',isL65=false,getProposal,showLayout,draw,onQueueSpacing}){
 const mainShare=architecture.entryOneShare??.5;
 const entryLabels=architecture.entrances.map((entry,i)=>entry.name??'Entry '+(i+1));
 panel.innerHTML=`<h2>Compare layouts</h2><p class="muted">Compare the current proposal with a reference layout using the same simulated arrivals.</p>
 <form class="comparison-form" novalidate>
 <label>Compare against<select id="comparison-reference"></select></label>
 <div class="simulation-basics" role="group" aria-labelledby="visitor-settings-title">
 <h3 id="visitor-settings-title">Visitor settings</h3>
 <div class="simulation-fields">
 <label>Visitors per run<input name="count" type="number" value="24" min="4" max="60" required></label>
 <label>Walk straight through (%)<input name="passThroughShare" type="number" value="25" min="0" max="100" step="1" required></label>
 <label>Seconds between arrivals<input name="arrival" type="number" value="2" min=".25" max="120" step="any" required></label>
 </div></div>
 <button class="primary-action">Run comparison</button>
 <details id="simulation-settings"><summary>Advanced settings</summary>
 <fieldset><legend>Entrances and destinations</legend><p class="muted">The three shopper weights set the relative mix. Equal weights give each type the same share.</p><div class="simulation-fields">
 <label>Entry 1 arrivals (%)<input name="entryOneShare" type="number" value="50" min="0" max="100" step="any" required></label>
 <label>Exit through arrival door (%)<input name="returnToEntranceShare" type="number" value="75" min="0" max="100" step="1" required></label>
 ${isL65?'<label>Visit a Running aisle first (%)<input name="runningAisleShare" type="number" value="80" min="0" max="100" step="1" required></label><p class="muted">Running aisles from left: Women’s Running, Running Shoes, Men’s Running. Assumed destination mix: 30%, 10%, 60% respectively.</p>':''}
 <label>Looking for a specific sport<input name="goalWeight" type="number" value="1" min="0" max="10" step="any" required></label>
 <label>Browsing without a target<input name="browseWeight" type="number" value="1" min="0" max="10" step="any" required></label>
 <label>Looking for promotions<input name="promotionWeight" type="number" value="1" min="0" max="10" step="any" required></label>
 </div></fieldset>
 <fieldset><legend>Walking and browsing</legend><div class="simulation-fields">
 <label>Walking speed (m/s)<input name="speed" type="number" value="1.25" min=".5" max="2" step=".05" required></label>
 <label>Time at a display (s)<input name="dwell" type="number" value="8" min="0" max="60" required></label>
 <label>Time allowed for walking and browsing (s)<input name="shoppingBudget" type="number" value="95" min="5" max="300" required></label>
 <label>How far visitors can see (m)<input name="sightRange" type="number" value="5" min="0" max="20" required></label>
 <label>Eye height (m)<input name="eyeHeight" type="number" value="1.6" min=".8" max="2.2" step=".05" required></label>
 <label>Field of view (°)<input name="viewAngle" type="number" value="180" min="30" max="180" step="1" required></label>
 <label>Space between visitors (m)<input name="personalSpace" type="number" value=".65" min="0" max="2" step=".05" required></label>
 <label>Head to a promotion display (%)<input name="tgAttraction" type="number" value="75" min="0" max="100" step="5" required></label>
 <label>May change destination after seeing a display (%)<input name="discoveryChance" type="number" value="65" min="0" max="100" step="5" required></label>
 </div></fieldset>
 <fieldset><legend>Fitting rooms and checkout</legend><div class="simulation-fields">
 <label>Intend to check out (%)<input name="checkoutIntent" type="number" value="35" min="0" max="100" step="1" required></label>
 <label>Try on selected clothing (%)<input name="fittingChance" type="number" value="45" min="0" max="100" step="5" required></label>
 <label>Time in fitting room (s)<input name="fittingSeconds" type="number" value="35" min="1" max="180" required></label>
 <label>Time at clothing return point (s)<input name="returnSeconds" type="number" value="4" min="1" max="60" required></label>
 <label>Space between people in line (m)<input name="queueSpacing" type="number" value=".65" min=".35" max="2" step=".05" required></label>
 <label>Time at checkout (s)<input name="serviceSeconds" type="number" value="12" min="1" max="60" required></label>
 </div></fieldset>
 <fieldset><legend>Repeat the comparison</legend><p class="muted">Use the same seed and number of runs to repeat a comparison.</p><div class="simulation-fields">
 <label>Random seed<input name="seed" type="number" value="65" min="0" max="4294967290" required></label>
 <label>Runs per layout<input name="repeats" type="number" value="3" min="2" max="8" required></label>
 </div></fieldset>
 </details></form><div class="analysis-progress" hidden><progress aria-label="Comparison progress"></progress> <button type="button" id="cancel-comparison">Cancel comparison</button></div><p class="muted" id="arrival-basis"></p><p class="muted" id="comparison-status" role="status"></p>
 <section id="comparison-overview" hidden><h3>Change from reference</h3><dl></dl></section>
 <div id="comparison-map" hidden><label>Heatmap<select aria-label="Heatmap"><option value="">Off</option><option value="Baseline">Reference</option><option>Proposal</option><option value="Delta">Change (proposal − reference)</option></select></label>
 <label>Heatmap arrivals<select id="heat-origin" aria-label="Heatmap arrivals"><option value="">All entrances</option></select></label></div>
 <p class="muted" id="heat-key" hidden></p><details id="comparison-detail" hidden><summary>All comparison metrics</summary><div class="analysis-table" id="comparison-results"></div></details><button id="comparison-export" type="button" hidden>Export results</button><details id="product-comparison" hidden><summary>Product and family exposure</summary><p class="muted">Share of arrivals who saw at least one display with this exact product or family name. A dash means the product was not assigned in that layout.</p><div class="analysis-table"></div><button type="button">Export product exposure CSV</button></details>
 <details id="observed-arrivals"><summary>Set arrivals from observed counts</summary>
 <p class="muted">Use the same observation window for both doors. Leave an unmeasured door blank.</p>
 <form class="merch-fields">
 <label>Duration (min)<input name="minutes" type="number" min=".01" step="any" required></label>
 <label>Entry 1 count<input name="entry1" type="number" min="0" step="1"></label>
 <label>Entry 2 count<input name="entry2" type="number" min="0" step="1"></label>
 <label>Assumed Entry 1 share if one door measured<input name="assumedEntry1Share" type="number" value=".5" min=".01" max=".99" step="any"></label>
 <button>Apply and save observation</button> <button type="button" id="clear-arrival-observation">Clear observation</button>
 </form><p class="muted" role="status"></p></details>
 <details id="observed-sales"><summary>Observed turnover per LM</summary><p class="muted">Enter totals for the selected reference layout and observation period. Save observations in this browser for the selected reference layout.</p><label>Observation period<input type="text" placeholder="e.g. September 2026"></label><div class="analysis-table"></div><button type="button" disabled>Export observed turnover CSV</button> <button type="button" id="save-observed-sales">Save observations</button><label>Import observed turnover CSV<input type="file" accept=".csv,text/csv"></label><p role="status" class="muted"></p></details>`;
 const [form,selector,table,exportButton]=['form','select:not(#comparison-reference)','#comparison-results','#comparison-export'].map(q=>panel.querySelector(q));
 for(const [name,label] of [
  ['entryOneShare',entryLabels[0]+' arrivals (%)'],
  ['entry1',entryLabels[0]+' count'],
  ['entry2',entryLabels[1]+' count'],
  ['assumedEntry1Share','Assumed '+entryLabels[0]+' share if one door measured']
 ]){
  panel.querySelector('[name="'+name+'"]').parentElement.firstChild.textContent=label;
 }
 for(const name of ['entryOneShare','assumedEntry1Share']){
  panel.querySelector('[name="'+name+'"]').defaultValue=String(name==='entryOneShare'?mainShare*100:mainShare);
 }
 const mapControls=panel.querySelector('#comparison-map');
 const overview=panel.querySelector('#comparison-overview');
 const comparisonDetail=panel.querySelector('#comparison-detail');
 const settingsPanel=panel.querySelector('#simulation-settings');
 const queueSpacing=form.elements.queueSpacing;
 queueSpacing.addEventListener('input',()=>{if(queueSpacing.validity.valid)onQueueSpacing?.(queueSpacing.valueAsNumber);});
 const key=panel.querySelector('#heat-key');
 const heatOrigin=panel.querySelector('#heat-origin');
 entryLabels.forEach((name,index)=>heatOrigin.add(new Option(name,String(index))));
 const productPanel=panel.querySelector('#product-comparison');
 const productTable=productPanel.querySelector('.analysis-table');
 const progressWrap=panel.querySelector('.analysis-progress');
 const progress=progressWrap.querySelector('progress');
 const compareButton=form.querySelector('button');
 const comparisonStatus=panel.querySelector('#comparison-status');
 let worker=null;
 function stop(){
  worker?.terminate();worker=null;
  progressWrap.hidden=true;compareButton.disabled=false;
 }
 panel.querySelector('#cancel-comparison').onclick=()=>{stop();comparisonStatus.textContent='Comparison cancelled.';};
 const reference=panel.querySelector('#comparison-reference');
 const saved=new Map();
 function updateReferences(change){
  const previous=reference.value;
  const renamed=change?.previous===previous;
  if(change){
   try{
    const old=salesKey(change.previous),next=salesKey(change.name),data=localStorage.getItem(old);
    if(data!==null){localStorage.setItem(next,data);localStorage.removeItem(old);}
   }catch{ /* An unavailable browser store cannot migrate observations. */ }
  }
  reference.replaceChildren(new Option(baselineName,''));
  saved.clear();
  try{
   for(const entry of library.list()){
    saved.set(entry.name,entry.runs);reference.add(new Option(entry.name,entry.name));
   }
  }catch{ /* PDF baseline remains available when browser storage is disabled. */ }
  reference.value=renamed?change.name:saved.has(previous)?previous:'';
  if(renamed)resetReference();
 }
 library.subscribe(updateReferences);updateReferences();
 const arrivalSection=panel.querySelector('#observed-arrivals');
 const entryForm=arrivalSection.querySelector('form'), observedStatus=arrivalSection.querySelector('[role=status]');
 const arrivalKey=JSON.stringify(['observed-arrivals-v2',storeId,...entryLabels]);
 const arrivalBasis=panel.querySelector('#arrival-basis');
 let observation=null;
 function activeObservation(){
  return observation&&['arrival','entryOneShare'].every(name=>form.elements[name].valueAsNumber===observation[name]);
 }
 function showArrivalBasis(){
  arrivalBasis.textContent=activeObservation()
   ?'Arrival assumptions use '+observation.minutes+' observed minutes · '+(observation.both?'both doors counted':'one door counted, one estimated')+'.'
   :observation?'Arrival assumptions are manually edited. Reapply the saved observation to use it.':''+entryLabels[0]+' defaults to '+(mainShare*100)+'% (assumed).';
 }
 for(const name of ['arrival','entryOneShare'])form.elements[name].addEventListener('input',showArrivalBasis);
 function applyObservation(fields){
  const estimate=arrivalCalibration(fields);
  if(estimate.arrival<.25||estimate.arrival>120)throw Error('The estimated interval falls outside the current simulation range (0.25–120 s).');
  form.elements.arrival.value=estimate.arrival.toPrecision(8);
  form.elements.entryOneShare.value=(estimate.entryOneShare*100).toPrecision(8);
  observation={...fields,...estimate,arrival:form.elements.arrival.valueAsNumber,entryOneShare:form.elements.entryOneShare.valueAsNumber};
  observedStatus.textContent='Applied '+estimate.arrival.toFixed(2)+' s between arrivals · '+(estimate.entryOneShare*100).toFixed(1)+'% from '+entryLabels[0]+'. '+
   (estimate.both?'Both doors observed.':'Unmeasured door estimated using the entered share.');
  showArrivalBasis();
 }
 entryForm.onsubmit=e=>{
  e.preventDefault();
  const fields=Object.fromEntries([...new FormData(entryForm)].map(([key,value])=>[key,value===''?null:Number(value)]));
  try{applyObservation(fields);}catch(error){observedStatus.textContent=error.message;return;}
  clear();
  try{localStorage.setItem(arrivalKey,JSON.stringify(fields));}
  catch{observedStatus.textContent+=' Browser storage is unavailable.';}
 };
 entryForm.querySelector('#clear-arrival-observation').onclick=()=>{
  try{localStorage.removeItem(arrivalKey);}catch{
   observedStatus.textContent='Saved observation could not be cleared.';return;
  }
  if(observation){
   for(const name of ['arrival','entryOneShare']){
    const input=form.elements[name];
    if(input.valueAsNumber===observation[name])input.value=input.defaultValue;
   }
  }
  observation=null;entryForm.reset();showArrivalBasis();clear();
  observedStatus.textContent='Saved observation cleared.';
 };
 try{
  const fields=JSON.parse(localStorage.getItem(arrivalKey)??'null');
  if(fields){
   applyObservation(fields);
   for(const name of ['minutes','entry1','entry2','assumedEntry1Share']){
    entryForm.elements[name].value=fields[name]??'';
   }
  }
 }catch{observedStatus.textContent='Saved arrival observation could not be read.';}
 showArrivalBasis();
 const observed=panel.querySelector('#observed-sales');
 const period=observed.querySelector('input');
 const salesExport=observed.querySelector('button');
 const salesSave=observed.querySelector('#save-observed-sales');
 const salesImport=observed.querySelector('input[type="file"]');
 const salesStatus=observed.querySelector('[role="status"]');
 const salesKey=(name=reference.value)=>JSON.stringify(['observed-turnover-v1',storeId,name]);
 const salesBasis=()=>JSON.stringify(zones.map(zone=>commercialLM(referenceRuns(),zone)));
 const salesTable=document.createElement('table');
 observed.querySelector('.analysis-table').append(salesTable);
 const headings=salesTable.insertRow();
 for(const name of ['Sport','Observed KRW','Reference LM','KRW / LM','Δ LM']){
  const cell=document.createElement('th');cell.scope='col';cell.textContent=name;headings.append(cell);
 }
 const salesRows=zones.map(zone=>{
  const row=salesTable.insertRow(),input=document.createElement('input');
  input.type='number';input.min='0';input.step='any';input.setAttribute('aria-label',zone+' observed KRW');
  row.insertCell().textContent=zone;row.insertCell().append(input);
  const cells=[row.insertCell(),row.insertCell(),row.insertCell()];
  input.oninput=editSales;
  return {zone,input,cells};
 });
 period.oninput=editSales;
 function editSales(){salesStatus.textContent='';showSales();}
 function observedSales(){
  return salesRows.map(({zone,input})=>{
   const lm=commercialLM(referenceRuns(),zone);
   const sales=input.value!==''&&input.checkValidity()?input.valueAsNumber:null;
   return {zone,lm,sales,turnover:sales!==null&&lm>0?sales/lm:null,delta:commercialLM(getProposal(),zone)-lm};
  });
 }
 function showSales(){
  const rows=observedSales();
  salesExport.disabled=!period.value.trim()||!rows.some(({sales})=>sales!==null);
  rows.forEach(({lm,turnover,delta},index)=>{
   const {cells}=salesRows[index];
   cells[0].textContent=lm.toFixed(1);
   cells[1].textContent=period.value.trim()&&turnover!==null
    ?turnover.toLocaleString('en',{maximumFractionDigits:0}):'—';
   cells[2].textContent=(delta>0?'+':'')+delta.toFixed(1);
  });
 }
 salesSave.onclick=()=>{
  const rows=observedSales();
  if(rows.some(({sales},index)=>sales===null&&!salesRows[index].input.validity.valid)){
   salesStatus.textContent='Review the entered sales amounts.';
   return;
  }
  try{
   if(!period.value.trim()&&rows.every(({sales})=>sales===null)){
    localStorage.removeItem(salesKey());salesStatus.textContent='Saved observations cleared.';return;
   }
   localStorage.setItem(salesKey(),JSON.stringify({
    basis:salesBasis(),period:period.value.trim(),sales:rows.map(({sales})=>sales)
   }));
   salesStatus.textContent='Observations saved in this browser.';
  }catch{salesStatus.textContent='Browser storage is unavailable.';}
 };
 function restoreSales(){
  period.value='';
  for(const {input} of salesRows)input.value='';
  salesStatus.textContent='';
  try{
   const data=JSON.parse(localStorage.getItem(salesKey())??'null');
   if(!data||data.basis!==salesBasis()||typeof data.period!=='string'||!Array.isArray(data.sales))return;
   period.value=data.period;
   salesRows.forEach(({input},index)=>{
    const value=data.sales[index];
    if(Number.isFinite(value)&&value>=0)input.value=String(value);
   });
  }catch{salesStatus.textContent='Saved observations could not be read.';}
 }
 salesExport.onclick=()=>{
  const rows=observedSales().filter(({sales})=>sales!==null);
  downloadCsv('l65-observed-turnover.csv',[
   turnoverHeader,
   ...rows.map(({zone,sales,lm,turnover,delta})=>[
    csvText('Layout: '+(reference.value||baselineName)),csvText('Period: '+period.value.trim()),
    csvText(zone),sales,lm,turnover??'',delta
   ].join(','))
  ]);
 };
 salesImport.onchange=async()=>{
  const file=salesImport.files[0];
  if(!file)return;
  const selected=reference.value;
  salesImport.disabled=true;
  try{
   if(file.size>65536)throw Error('Select an observed turnover CSV under 64 KB.');
   const text=await file.text();
   if(selected!==reference.value)return;
   const metres=new Map(observedSales().map(({zone,lm})=>[zone,lm]));
   const imported=readTurnoverCsv(text,selected||baselineName,metres);
   period.value=imported.period;
   for(const {zone,input} of salesRows)input.value=imported.amounts.has(zone)?String(imported.amounts.get(zone)):'';
   showSales();
   salesStatus.textContent='Observations imported. Save to keep them in this browser.';
  }catch(error){salesStatus.textContent=error.message;}
  finally{salesImport.value='';salesImport.disabled=false;}
 };
 let result,settings,mesh,max,deltaMax,visible=false;
 const referenceRuns=()=>saved.get(reference.value)??baseline;
 const showAnalyzedLayout=()=>showLayout(selector.value==='Baseline'?referenceRuns():getProposal());
 function showHeat(){
  if(mesh){scene.remove(mesh);mesh.geometry.dispose();mesh.material.dispose();mesh.dispose();mesh=null;}
  const heat=heatOrigin.value===''?result?.heat:result?.heatByEntry[Number(heatOrigin.value)];
  const cells=heat?.[selector.value];key.hidden=!cells;
  if(cells){
   const delta=selector.value==='Delta';
   key.textContent=delta
    ?cells.length?'Change in visitor-seconds per cell · blue decrease, red increase (±'+deltaMax.toFixed(2)+')':'No occupancy change across paired trials.'
    :'Mean visitor-seconds per 0.5 m cell · blue to red (0–'+max.toFixed(1)+')';
   mesh=new T.InstancedMesh(new T.PlaneGeometry(.5,.5).rotateX(-Math.PI/2),new T.MeshBasicMaterial({depthTest:false,transparent:true,opacity:.76}),cells.length);
   mesh.renderOrder=1;mesh.visible=visible;
   const matrix=new T.Matrix4(),color=new T.Color();
   cells.forEach(({x,z,seconds},i)=>{mesh.setMatrixAt(i,matrix.makeTranslation(x,.06,z));mesh.setColorAt(i,delta?color.setHSL(seconds<0?.61:.025,.85,.88-.43*Math.abs(seconds)/deltaMax):color.setHSL(.64*(1-seconds/max),.8,.52));});
   if(heatOrigin.value!=='')key.textContent+=' · Arrivals from '+heatOrigin.selectedOptions[0].textContent+' · shared color scale';
   scene.add(mesh);
  }
  if(visible)showAnalyzedLayout();
  else draw();
 }
 selector.onchange=showHeat;
 heatOrigin.onchange=showHeat;
 reference.onchange=resetReference;
 function resetReference(){
  restoreSales();
  clear();
 }
 restoreSales();
 showSales();
 function clear(stale=false){const wasActive=Boolean(result||worker);stop();comparisonStatus.textContent=stale&&wasActive?'Proposal changed. Run the comparison again to refresh results.':'';showSales();result=null;mapControls.hidden=true;overview.hidden=true;comparisonDetail.hidden=true;selector.value='';table.replaceChildren();exportButton.hidden=true;productPanel.hidden=true;productTable.replaceChildren();showHeat();}
 function readSettings(){
  if(!form.checkValidity())throw Error('Review the highlighted simulation setting.');
  const values=Object.fromEntries([...new FormData(form)].map(([k,v])=>[k,percentageSettings.has(k)?Number(v)/100:Number(v)]));
  if(values.goalWeight+values.browseWeight+values.promotionWeight===0)throw Error('Set at least one positive shopper profile weight.');
  return values;
 }
 form.onsubmit=e=>{
  e.preventDefault();
  clear();
  let parsed;
  try{parsed=readSettings();}catch(error){if(settingsPanel.querySelector(':invalid')||form.elements.goalWeight.valueAsNumber+form.elements.browseWeight.valueAsNumber+form.elements.promotionWeight.valueAsNumber===0)settingsPanel.open=true;form.reportValidity();comparisonStatus.textContent=error.message;return;}
  const {repeats,...config}=parsed;
  const usesObservation=activeObservation();
  settings={...config,repeats,...(usesObservation?{
   observationMinutes:observation.minutes,observedEntry1:observation.entry1??'',observedEntry2:observation.entry2??'',
   entryCoverage:observation.both?'Two doors observed':'One door observed; other estimated'
  }:{})};
  let task;
  try{
   task=new Worker(new URL('./analysis-worker.js',import.meta.url),{type:'module'});
   worker=task;
   progress.max=repeats*2;progress.value=0;
   progressWrap.hidden=false;compareButton.disabled=true;
   comparisonStatus.textContent='Running paired simulations…';
   task.onmessage=({data})=>{
    if(worker!==task)return;
    if(data.kind==='progress'){progress.value=data.complete;return;}
    stop();
    if(data.kind==='error'){comparisonStatus.textContent=data.message;return;}
    result=data.result;renderResult();
    comparisonStatus.textContent='Completed '+repeats+' paired trials.';
   };
   task.onerror=()=>{if(worker===task){stop();comparisonStatus.textContent='Unable to run background comparison.';}};
   task.postMessage({architecture,reference:referenceRuns(),proposal:getProposal(),config,repeats});
  }catch(error){stop();comparisonStatus.textContent=error.message;}
 };
 function renderResult(){
  max=Math.max(.001,...[...result.heat.Baseline,...result.heat.Proposal].map(c=>c.seconds));
  deltaMax=Math.max(.001,...[result.heat,...result.heatByEntry].flatMap(heat=>heat.Delta.map(c=>Math.abs(c.seconds))));
  const summary=(layout,metric)=>{
   const rows=layout==='Paired delta'?result.deltas:result.trials.filter(r=>r.layout===layout);
   const values=rows.map(r=>r[metric]).filter(Number.isFinite);
   if(!values.length)return '—';
   const mean=values.reduce((a,b)=>a+b,0)/values.length,f=metric.endsWith(' rate')?100:1;
   return (mean*f).toFixed(1)+' ('+(Math.min(...values)*f).toFixed(1)+'–'+(Math.max(...values)*f).toFixed(1)+')';
  };
  const overviewMetrics=[
   ['meanCongestionDelay','Congestion delay per visitor',' s'],
   ['meanProductExposures','Product exposures per visitor',''],
   ['meanQueueWait','Queue wait per visitor',' s']
  ];
  const changes=overview.querySelector('dl');
  changes.replaceChildren();
  for(const [metric,label,unit] of overviewMetrics){
   const average=result.deltas.reduce((total,trial)=>total+trial[metric],0)/result.deltas.length;
   const rounded=Number(average.toFixed(1));
   const term=document.createElement('dt'),value=document.createElement('dd');
   term.textContent=label;
   value.textContent=rounded===0?'No change':(rounded>0?'+':'−')+Math.abs(rounded).toFixed(1)+unit;
   changes.append(term,value);
  }
  overview.hidden=false;
  comparisonDetail.hidden=false;
  const arrivalNames={entry1Arrivals:entryLabels[0]+' arrivals',entry2Arrivals:entryLabels[1]+' arrivals',entry1Exits:entryLabels[0]+' exits',entry2Exits:entryLabels[1]+' exits'};
  entryLabels.forEach((entry,i)=>{
   arrivalNames['entry'+(i+1)+'Arrivals']=entry+' assigned arrivals';
   arrivalNames['entry'+(i+1)+'Unrouted']=entry+' arrivals without a route';
   arrivalNames['Entry '+(i+1)+' walkable approach rate']=entry+' walkable approaches';
   entryLabels.forEach((exit,j)=>{arrivalNames['entry'+(i+1)+'Exit'+(j+1)]=entry+' → '+exit;});
  });
  const rows=[['Metric · mean (min–max)',reference.value||baselineName,'Proposal','Paired Δ']];
  for(const metric of Object.keys(result.trials[0]).slice(2))rows.push([(arrivalNames[metric]??metric)+(metric.endsWith(' rate')?' (%)':''),summary('Baseline',metric),summary('Proposal',metric),summary('Paired delta',metric)]);
  table.replaceChildren();
  const note=document.createElement('p');
  note.className='muted';
  note.textContent='Zone entry includes walk-throughs near the nearest fixture. Zone dwell counts completed display stops.';
  const t=document.createElement('table');table.append(note,t);
  rows.forEach((row,i)=>{const tr=t.insertRow();for(const value of row){const cell=document.createElement(i?'td':'th');cell.textContent=value;tr.append(cell);}});
  renderProducts();
  exportButton.hidden=false;mapControls.hidden=false;selector.value='Proposal';showHeat();
 }
 function renderProducts(){
  const groups=new Map();
  for(const record of result.productTrials){
  const label=record.kind==='family'?'Family · '+record.name:record.name;
   if(!groups.has(label))groups.set(label,{Baseline:[],Proposal:[],source:shoeSource(record)});
   groups.get(label)[record.layout].push(record.rate);
  }
  productPanel.hidden=groups.size===0;
  productTable.replaceChildren();
  if(!groups.size)return;
  const table=document.createElement('table');productTable.append(table);
  const format=value=>value===null?'—':(value*100).toFixed(1);
  const average=values=>values.length?values.reduce((a,b)=>a+b,0)/values.length:null;
  const heading=table.insertRow();
  for(const title of ['Display','Reference (%)','Proposal (%)','Δ (pp)','Source']){
   const cell=document.createElement('th');cell.scope='col';cell.textContent=title;heading.append(cell);
  }
  for(const [name,values] of [...groups].sort(([a],[b])=>a.localeCompare(b))){
   const a=average(values.Baseline),b=average(values.Proposal);
   const row=table.insertRow();
   for(const value of [name,format(a),format(b),format(a===null||b===null?null:b-a)]){
    row.insertCell().textContent=value;
   }
   const sourceCell=row.insertCell();
   if(values.source){
    const link=document.createElement('a');
    link.href=values.source.file;link.target='_blank';link.rel='noopener';
    link.textContent='L65 PDF p. '+values.source.page;
    link.setAttribute('aria-label','Open catalogue photo for '+name+', L65 PDF page '+values.source.page);
    sourceCell.append(link);
   }
  }
 }
 productPanel.querySelector('button').onclick=()=>{
  const rows=result.productTrials.map(r=>[
   csvText(r.layout),r.seed,csvText(r.kind),csvText('Name: '+r.name),r.customers,r.rate,shoeSource(r)?.page??''
  ].join(','));
  downloadCsv('product-exposure.csv',['Layout,Seed,Type,Name,Customers exposed,Rate,L65 PDF source page',...rows]);
 };
 exportButton.onclick=()=>{
  const keys=Object.keys(result.trials[0]);
  const quote=value=>'"'+String(value).replaceAll('"','""')+'"';
  const exportSettings={...settings,entry1Name:entryLabels[0],entry2Name:entryLabels[1]};
  const configKeys=Object.keys(exportSettings);
  const csv=[['Reference',...keys,...configKeys.map(k=>'Config '+k)].join(','),...[...result.trials,...result.deltas].map(r=>[quote('Snapshot: '+(reference.value||baselineName)),...keys.map(k=>quote(r[k])),...configKeys.map(k=>quote(exportSettings[k]))].join(','))].join('\n');
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.download='l65-scenario-comparison.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
 };
 return {clear,getPlaybackConfig(){const {repeats,...config}=readSettings();return config;},setVisible(value){visible=value;if(mesh)mesh.visible=value;if(visible)showAnalyzedLayout();else draw();}};
}
