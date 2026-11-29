export const runningShoes=[
 ['8960535',28],['8960547',28],['8999015',28],['8962853',28],['8961360',28],['8963782',28],
 ['8958667',29],['8926930',29],['8958670',29],['8958672',29],['8964135',29],['8958673',29]
].map(([code,page])=>({code,page,file:'./reference/running-shoes/'+code+'.jpg'}));

export function shoeReferences(family){
 return family==='Men’s shoes'?runningShoes:[];
}

export function shoeReferenceAt(family,bay,side){
 const references=shoeReferences(family);
 if(!references.length)return undefined;
 return references[((bay-1)*2+(side===1?1:0))%references.length];
}
