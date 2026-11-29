export const turnoverHeader='Reference,Observation period,Sport,Observed KRW,Reference LM,KRW per LM,Proposal minus reference LM';

export function readTurnoverCsv(text,reference,commercialMetres){
 const [header,...rows]=text.replace(/^\uFEFF/,'').trimEnd().split(/\r?\n/);
 if(header!==turnoverHeader||!rows.length)throw Error('Use a CSV exported from Observed turnover per LM.');
 const amounts=new Map();
 let period;
 for(const row of rows){
  const cells=row.match(/^"((?:[^"]|"")*)","((?:[^"]|"")*)","((?:[^"]|"")*)",([^,]+),([^,]+),([^,]*),([^,]*)$/);
  if(!cells)throw Error('An observation row has an invalid CSV format.');
  const [layout,label,zone]=cells.slice(1,4).map(value=>value.replaceAll('""','"'));
  if(layout!=='Layout: '+reference||!commercialMetres.has(zone)||Number(cells[5])!==commercialMetres.get(zone)){
   throw Error('Select the matching reference layout before importing.');
  }
  const amount=Number(cells[4]);
  if(!label.startsWith('Period: ')||!label.slice(8).trim()||(period!==undefined&&period!==label.slice(8))||
   !cells[4].trim()||!Number.isFinite(amount)||amount<0||amounts.has(zone)){
   throw Error('Use one observation period and one non-negative sales amount per sport.');
  }
  period=label.slice(8);
  amounts.set(zone,amount);
 }
 return {period,amounts};
}
