
const AUTO_MATERIAL_LABEL="Clay + varnish (automatic recipe)";
type Recipe={small?:number;medium?:number;large?:number;useCustom?:boolean;customClayGrams?:number|null;customVarnishMl?:number|null};
export async function currentProductionCosts(admin:any,productIds:string[]){
 const ids=[...new Set(productIds)];const out=new Map<string,number>();if(!ids.length)return out;
 const[{data:rows,error:rowError},{data:products,error:productError},{data:presets},{data:supplies}]=await Promise.all([
  admin.from("product_cost_rows").select("product_id,label,amount,kind").in("product_id",ids),
  admin.from("products").select("id,material_recipe").in("id",ids),
  admin.from("material_usage_presets").select("clay_grams,varnish_ml,sort_order,active").eq("active",true).order("sort_order"),
  admin.from("packaging_supplies").select("quantity,total_cost,material_role,active").eq("active",true).eq("kind","material")
 ]);
 if(rowError||productError)throw new Error("Could not calculate current product material costs.");
 for(const row of rows||[])if(row.kind==="production"&&row.label!==AUTO_MATERIAL_LABEL)out.set(row.product_id,(out.get(row.product_id)||0)+Number(row.amount||0));
 const p=(presets||[]).sort((a:any,b:any)=>Number(a.sort_order)-Number(b.sort_order));
 const claySupply=(supplies||[]).find((x:any)=>x.material_role==="clay"),varnishSupply=(supplies||[]).find((x:any)=>x.material_role==="varnish");
 const clayUnit=claySupply&&Number(claySupply.quantity)>0?Number(claySupply.total_cost)/Number(claySupply.quantity):0;
 const varnishUnit=varnishSupply&&Number(varnishSupply.quantity)>0?Number(varnishSupply.total_cost)/Number(varnishSupply.quantity):0;
 for(const product of products||[]){const r=(product.material_recipe||{}) as Recipe;let clay=0,varnish=0;if(r.useCustom){clay=Number(r.customClayGrams||0);varnish=Number(r.customVarnishMl||0)}else{const counts=[Number(r.small||0),Number(r.medium||0),Number(r.large||0)];for(let i=0;i<3;i++){clay+=Number(p[i]?.clay_grams||0)*counts[i];varnish+=Number(p[i]?.varnish_ml||0)*counts[i]}}out.set(product.id,(out.get(product.id)||0)+clay*clayUnit+varnish*varnishUnit)}
 return out;
}
