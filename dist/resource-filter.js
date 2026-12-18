export const resourceTextLimit=512;

// HTML maxLength and storage both count UTF-16 code units. Do not keep half
// of a supplementary character at the end of a pasted or restored query.
export function limitResourceText(text) {
  return text.slice(0,resourceTextLimit).replace(/[\uD800-\uDBFF]$/,'');
}

export function resourceRangeError({minimum,minY,maxY}) {
  if(!Number.isInteger(minimum)||minimum<0||minimum>429496)return 'minimum';
  if(!Number.isInteger(minY)||!Number.isInteger(maxY)||minY<0||maxY>255||minY>maxY)return 'height';
}

// A draft from the hidden layer must never replace its last accepted range.
export function resourceFilterDraft(mode,current,inputs) {
  return {minimum:0,minY:0,maxY:255,...current,
    text:limitResourceText(inputs.text),
    ...(inputs.excludedIds ? {id:'',excludedIds:inputs.excludedIds} : {id:inputs.id}),
    ...(mode==='FLUID' ? {minimum:inputs.minimum} : {minY:inputs.minY,maxY:inputs.maxY})};
}
