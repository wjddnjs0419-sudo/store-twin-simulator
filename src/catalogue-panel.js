import { indexWorkbook } from './catalogue-evidence.js';
import reviewed from './lab-catalog.json';

export async function openCatalogue(panel){
 const root='./reference/catalogue/';
 const form=document.createElement('div');
 form.innerHTML='<label>Search source rows<input type="search" placeholder="Code, name, material or sheet"></label><p class="muted" role="status"></p>';
 panel.append(form);
 const input=form.querySelector('input'),status=form.querySelector('p');
 const result=document.createElement('div');panel.append(result);
 try{
  const response=await fetch(root+'index.json');
  if(!response.ok)throw Error('missing');
  const catalogue=await response.json();
  const rows=indexWorkbook(catalogue.sheets);
  function render(){
   const terms=input.value.toLowerCase().trim().split(/\s+/);
   const matches=rows.filter(r=>{
    const searchable=[r.sheet,...Object.values(r.cells),...(r.evidence?.notes??[]).map(note=>note.text)].join(' ').toLowerCase();
    return terms.every(term=>searchable.includes(term));
   });
   status.textContent=matches.length+' matching source rows. Showing up to 20.';
   result.replaceChildren();
   for(const row of matches.slice(0,20)){
    const card=document.createElement('details');card.className='card';
    const title=document.createElement('summary');
    const name=row.sheet==='TOTAL'?row.cells[4]:row.sheet==='Sheet6'?row.cells[2]:row.cells[3];
    title.textContent=[row.sheet+'!'+row.row,row.cells[1],name].filter(Boolean).join(' · ');
    card.append(title);
    card.addEventListener('toggle',()=>{
     if(!card.open||card.children.length>1)return;
     if(row.evidence){
      const evidence=document.createElement('ul');
      evidence.className='muted';
      const add=(text,source)=>{const li=document.createElement('li');li.textContent=text+' · '+source;evidence.append(li);};
      add('Item code '+row.evidence.code,row.evidence.source);
      if(row.evidence.material)add('Material: '+row.evidence.material.text,row.evidence.material.source);
      for(const token of row.evidence.tokens)add('Dimension text: '+token.text+(token.mm===null?' (check source unit)':' = '+token.mm+' mm'),token.source);
      for(const note of row.evidence.notes)add('Sheet6 wording: '+note.text,note.source);
      card.append(evidence);
     }
     const info=document.createElement('dl');card.append(info);
     for(const [col,value] of Object.entries(row.cells)){
      const key=document.createElement('dt'), val=document.createElement('dd');
      key.textContent=row.header?.[col]??'Column '+col;val.textContent=value;info.append(key,val);
     }
     for(const picture of row.images){
      const im=document.createElement('img');im.src=root+picture.file;
      im.alt=row.sheet+' row '+row.row+' column '+picture.column;card.append(im);
     }
     const item=reviewed.find(i=>i.code===String(row.cells[1]));
     const note=document.createElement('p');note.className='muted';
     note.textContent=item?'Representative model available. See the fixture or merchandising selector for supported grids.':'Source record. Geometry and mounting compatibility await validation.';
     card.append(note);
    });
    result.append(card);
   }
  }
  input.oninput=render;render();
 }catch{
  status.textContent='Local catalogue unavailable. Import the original workbook using scripts/import-catalogue.py.';
  input.disabled=true;
 }
}
