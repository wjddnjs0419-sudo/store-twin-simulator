import { plannedDisplays } from './planned-displays.js';
import { shoeReferenceAt,shoeReferences } from './running-shoe-references.js';
import { bayFamilies,assignBayFamily } from './l65-families.js';
import { visuals } from './visual-merch.js';
import catalog from './lab-catalog.json';
import { compatible, quantities, supportsUprightShelf, partStatuses, attachmentIssue, attachToBar, supportsMountedBasket } from './merch.js';

export function mountMerch(panel, getRuns, update){
 let position={bay:1,face:1,slot:20};
 function renderPanel(run){
  panel.replaceChildren();
  if(!run){panel.textContent='Choose one fixture on the plan, or open Find a fixture.';return;}
  panel.innerHTML=`<h2>Product display</h2><p class="muted display-fixture"></p><div class="merch-fields"></div><div class="merch-elevation"></div><div class="slot-actions" style="flex-wrap:wrap"></div><div class="merch-items"></div>`;
  panel.querySelector('.display-fixture').textContent=[run.zone,run.family,run.type].filter(Boolean).join(' · ');
  const fields=panel.querySelector('.merch-fields'), actions=panel.querySelector('.slot-actions');
  const matching=b=>b.bay===position.bay&&b.face===position.face&&b.slot===position.slot;
  for(const [key,label,max] of [['bay','Section (bay)',run.bays],['face','Display side',run.faces],['slot','Mounting slot',run.type==='Low Grid'?24:44]]){
   position[key]=Math.min(position[key],max);
   const wrapper=document.createElement('label'), select=document.createElement('select');
   wrapper.textContent=label;
   for(let i=1;i<=max;i++)select.add(new Option(key==='face'?i+' · '+(run.faceZones?.[i-1]??run.zone):String(i),String(i)));
   select.value=position[key];select.onchange=()=>{position[key]=Number(select.value);renderPanel(run);};
   fields.append(wrapper);wrapper.append(select);
  }
  const family=document.createElement('p');family.className='muted';
  const ranges=bayFamilies(run,position.face,position.bay);
  family.textContent=ranges.length?ranges.map(range=>range.name+' · '+range.source).join(' / '):
   run.family?'Row family: '+run.family:'Product family unassigned.';
  const familyForm=document.createElement('form');
  const familyLabel=document.createElement('label');familyLabel.textContent='Bay product family';
  const familyInput=document.createElement('input');familyInput.maxLength=100;familyInput.value=ranges.length===1?ranges[0].name:'';
  const applyFamily=document.createElement('button');applyFamily.textContent='Set bay family';
  familyLabel.append(familyInput);familyForm.append(familyLabel,applyFamily);
  familyForm.onsubmit=e=>{
   e.preventDefault();
   if(!familyInput.value.trim())return;
   update(run.id,{familyRanges:assignBayFamily(run,position.face,position.bay,familyInput.value)});
  };
  const clearFamily=document.createElement('button');clearFamily.type='button';clearFamily.textContent='Clear bay family';clearFamily.disabled=!ranges.length;
  clearFamily.onclick=()=>update(run.id,{familyRanges:assignBayFamily(run,position.face,position.bay,'')});
  familyForm.append(clearFamily);
  fields.after(family,familyForm);
  const sourceShoes=ranges.flatMap(range=>shoeReferences(range.name));
  if(sourceShoes.length){
   const refs=document.createElement('details');refs.className='shoe-reference';
   const caption=document.createElement('summary');caption.textContent='PDF shoe assortment';refs.append(caption);
   const display=plannedDisplays(run).find(entry=>entry.bay===position.bay&&
    entry.face===(position.face===2?-1:1)&&shoeReferences(entry.displayName).length);
   const displayed=new Set(display?[-1,1].map(side=>shoeReferenceAt(display.displayName,display.bay,side)?.code):[]);
   const placement=document.createElement('p');placement.className='muted';
   placement.textContent=display
    ?'Modeled on this bay: '+[...displayed].join(', ')+' · '+display.levels.length+' shelf levels.'
    :'This bay has no automatic shoe display.';
   const grid=document.createElement('div');grid.className='shoe-reference-grid';refs.append(placement,grid);
   for(const shoe of sourceShoes){
    const sample=document.createElement('figure'),image=document.createElement('img'),label=document.createElement('figcaption');
    image.src=shoe.file;image.alt='Shoe '+shoe.code;image.loading='lazy';label.textContent=shoe.code+' · p.'+shoe.page;
    if(displayed.has(shoe.code))label.textContent+=' · on this bay';
    sample.append(image,label);grid.append(sample);
   }
   familyForm.after(refs);
  }
  const elevation=panel.querySelector('.merch-elevation');
  elevation.setAttribute('role','group');
  elevation.setAttribute('aria-label','Front elevation for selected bay and selling face');
  const bars=new Map(run.merchandising.filter(bar=>bar.bay===position.bay&&bar.face===position.face)
   .map(bar=>[bar.slot,bar]));
  const slots=run.type==='Low Grid'?24:44;
  for(let slot=slots;slot>=1;slot--){
   const bar=bars.get(slot);
   const row=document.createElement('div');row.className='elevation-row';
   const ruler=document.createElement('span');
   ruler.textContent=slot===slots||slot===1||slot%5===0?slot:'';
   ruler.setAttribute('aria-hidden','true');
   const track=document.createElement('button');track.type='button';
   track.setAttribute('aria-label','Select mounting slot '+slot+(bar?' · '+bar.items.length+' attachments':''));
   track.setAttribute('aria-pressed',String(position.slot===slot));
   if(bar)track.classList.add('occupied');
   track.tabIndex=slot===position.slot?0:-1;
   track.onclick=()=>{position.slot=slot;renderPanel(run);panel.querySelector('.elevation-row button[aria-pressed=true]').focus();};
   track.onkeydown=e=>{
    if(e.key!=='ArrowUp'&&e.key!=='ArrowDown')return;
    e.preventDefault();position.slot=Math.max(1,Math.min(slots,slot+(e.key==='ArrowUp'?1:-1)));
    renderPanel(run);panel.querySelector('.elevation-row button[aria-pressed=true]').focus();
   };
   for(const item of bar?.items??[]){
    const marker=document.createElement('span');
    marker.className=item.product||item.visual?'display-marker':'attachment-marker';
    marker.style.left=(5+90*(position.face===2?1-item.offset:item.offset))+'%';
    marker.title=[item.code,item.product,item.visual].filter(Boolean).join(' · ');
    track.append(marker);
   }
   row.append(ruler,track);elevation.append(row);
  }
  const bar=run.merchandising.find(matching);
  const setItems=items=>update(run.id,{merchandising:run.merchandising.map(b=>matching(b)?{...b,items}:b)});
  function button(parent,name,fn){
   const b=document.createElement('button');b.type='button';b.textContent=name;b.onclick=fn;parent.append(b);
  }
  const mountingStatus=document.createElement('p');
  mountingStatus.className='muted';mountingStatus.setAttribute('role','status');actions.after(mountingStatus);
  button(actions,bar?.mount==='upright'?'Remove upright shelf':bar?'Remove bar':'Add bar',()=>{
   if(bar&&supportsMountedBasket(run,bar)){
    mountingStatus.textContent='This Hanging Bar supports a basket two slots above. Remove the basket first.';
    return;
   }
   update(run.id,{merchandising:bar?run.merchandising.filter(b=>!matching(b)):[...run.merchandising,{...position,items:[]}]});
  });
  if(!bar&&supportsUprightShelf(run))button(actions,'Add upright shelf',()=>update(run.id,{merchandising:[
   ...run.merchandising,{...position,mount:'upright',items:[{code:'5104408',offset:.5,product:''}]}
  ]}));
  const bom=document.createElement('details');bom.className='parts-summary';
  const summary=document.createElement('summary');summary.textContent='Proposal parts list';bom.append(summary);
  const runs=getRuns(),parts=quantities(runs),partStatus=partStatuses(runs);
  const table=document.createElement('table');table.className='analysis-table';
  const heading=table.insertRow();
  for(const title of ['Item code','Quantity','Status']){const th=document.createElement('th');th.scope='col';th.textContent=title;heading.append(th);}
  for(const [code,count] of parts){
   const tr=table.insertRow();
   for(const value of [code,count,partStatus(code)])tr.insertCell().textContent=value;
  }
  bom.append(table);panel.append(bom);
  button(bom,'Export parts CSV',()=>{
   const a=document.createElement('a');
   a.href=URL.createObjectURL(new Blob(['Item code,Quantity,Status\n'+parts.map(([code,count])=>[code,count,partStatus(code)].join(',')).join('\n')],{type:'text/csv'}));
   a.download='l65-parts.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
  });
  if(bar){
   const root=panel.querySelector('.merch-items'), select=document.createElement('select');
   select.ariaLabel='Catalogue attachment';
   for(const item of catalog.filter(i=>compatible(i,run.type)))select.add(new Option(item.name,item.code));
   if(bar.mount!=='upright')root.append(select);
   if(bar.mount!=='upright'&&select.options.length)button(root,'Mount attachment',()=>{
    try{update(run.id,{merchandising:attachToBar(run,bar,{code:select.value,offset:.5,product:''})});}
    catch(error){mountingStatus.textContent=error.message;}
   });
   bar.items.forEach((item,index)=>{
    const row=document.createElement('div');row.className='card';root.append(row);
    const title=document.createElement('strong');title.textContent=catalog.find(i=>i.code===item.code)?.name??item.code;row.append(title);
    const issue=attachmentIssue(run,bar,item);
    if(issue){const warning=document.createElement('p');warning.className='muted';warning.textContent=issue;row.append(warning);}
    for(const [key,caption,kind] of [['offset','Position along bar','range'],['product','Product / family','text']]){
     if(key==='offset'&&bar.mount==='upright')continue;
     const label=document.createElement('label'),input=document.createElement('input');label.textContent=caption;
     input.type=kind;if(kind==='range'){input.min=0;input.max=1;input.step=.01;} input.value=item[key];
     input.onchange=()=>setItems(bar.items.map((a,i)=>i===index?{...a,[key]:kind==='range'?input.valueAsNumber:input.value}:a));
     label.append(input);row.append(label);
    }
    const assetLabel=document.createElement('label'),asset=document.createElement('select');
    assetLabel.textContent='Display asset (proxy)';
    asset.add(new Option('None',''));
    for(const name of Object.keys(visuals))asset.add(new Option(name,name));
    asset.value=item.visual??'';
    asset.onchange=()=>setItems(bar.items.map((a,i)=>i===index?{...a,visual:asset.value||undefined}:a));
    assetLabel.append(asset);row.append(assetLabel);
    if(bar.mount!=='upright')button(row,'Remove attachment',()=>setItems(bar.items.filter((_,i)=>i!==index)));
   });
  }
 }
 return renderPanel;
}
