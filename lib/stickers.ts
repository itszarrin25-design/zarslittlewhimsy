import { siteConfig } from "./site-config";
export function calculateStickerCount(itemCount:number, subtotal:number){
  const r=siteConfig.stickerProgram.rules;
  let count:number=r.base;
  if(itemCount>=3) count=Math.max(count,r.quantity3Plus);
  if(itemCount>=5) count=Math.max(count,r.quantity5Plus);
  if(subtotal>=600) count=Math.max(count,r.subtotal600Plus);
  return count;
}
