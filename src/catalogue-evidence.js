const dimensions=/(?:^|[^\d.])(\d+(?:\.\d+)?)\s*(mm|cm|m)(?![a-z])/gi;
const factor={mm:1,cm:10,m:1000};

function address(column,row){
 let label='',n=Number(column);
 while(n>0){n--;label=String.fromCharCode(65+n%26)+label;n=Math.floor(n/26);}
 return label+row;
}

export function indexWorkbook(sheets){
 const notes=new Map();
 for(const sheet of sheets)if(sheet.name==='Sheet6'){
  for(const row of sheet.rows){
   const code=String(row.cells[1]??'');
   if(!/^\d+$/.test(code)||typeof row.cells[2]!=='string')continue;
   if(!notes.has(code))notes.set(code,[]);
   notes.get(code).push({text:row.cells[2],source:'Sheet6!B'+row.row});
  }
 }
 return sheets.flatMap(sheet=>sheet.rows.map(row=>{
  const header=sheet.name==='Sheet6'?null:sheet.rows[0]?.cells;
  const source=column=>sheet.name+'!'+address(column,row.row);
  const code=String(row.cells[1]??'');
  const materialColumn=Object.keys(header??{}).find(col=>header[col]==='MATERIAL');
  const tokens=Object.entries(row.cells).flatMap(([col,value])=>{
   if(typeof value!=='string')return [];
   return [...value.matchAll(dimensions)].map(([,amount,unit])=>{
    // Preserve implausible metre tokens (for example, 36M) for review instead of converting them.
    const n=Number(amount), normalizedUnit=unit.toLowerCase();
    return {text:amount+' '+unit,source:source(col),mm:normalizedUnit==='m'&&n>10?null:n*factor[normalizedUnit]};
   });
  });
  return {...row,sheet:sheet.name,header,evidence:/^\d+$/.test(code)?{
   code,source:source(1),material:materialColumn&&row.cells[materialColumn]?{text:row.cells[materialColumn],source:source(materialColumn)}:null,
   tokens,notes:sheet.name==='Sheet6'?[]:notes.get(code)??[]
  }:null};
 }));
}
