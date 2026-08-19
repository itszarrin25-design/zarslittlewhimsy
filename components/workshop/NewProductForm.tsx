"use client";

import {useMemo,useState} from "react";
import {money} from "@/lib/format";
import type {MaterialRecipe,MaterialUsagePreset,PackagingSupply,ProductStatus} from "@/lib/types";
import {calculatePerPiecePackagingCost,calculateSingleItemParcelEstimate} from "@/lib/costing";
import {recipeMaterialCost} from "@/lib/material-costing";
import MaterialRecipeEditor from "@/components/workshop/MaterialRecipeEditor";

type CostRow={label:string;amount:number;kind:"production"};
type VariantDraft={color:string;stock:string};
type PhotoDraft={id:number;assignment:string};

const initialRows:CostRow[]=[
  {label:"Hardware",amount:0,kind:"production"},
  {label:"Paint / other finishing",amount:0,kind:"production"}
];

export default function NewProductForm({
  supplies,
  presets
}:{
  supplies:PackagingSupply[];
  presets:MaterialUsagePreset[];
}){
  const live=!!process.env.NEXT_PUBLIC_SUPABASE_URL;
  const[name,setName]=useState("");
  const[category,setCategory]=useState("Keychains");
  const[price,setPrice]=useState(0);
  const[status,setStatus]=useState<ProductStatus>("draft");
  const[stock,setStock]=useState("");
  const[description,setDescription]=useState("");
  const[weight,setWeight]=useState("");
  const[dimensionLength,setDimensionLength]=useState("");
  const[dimensionWidth,setDimensionWidth]=useState("");
  const[dimensionHeight,setDimensionHeight]=useState("");
  const[dimensionUnit,setDimensionUnit]=useState<"cm"|"mm">("cm");
  const[variants,setVariants]=useState<VariantDraft[]>([]);
  const[photos,setPhotos]=useState<PhotoDraft[]>([{id:1,assignment:"general"}]);
  const[rows,setRows]=useState<CostRow[]>(initialRows);
  const[recipe,setRecipe]=useState<MaterialRecipe>({small:0,medium:0,large:0});
  const[message,setMessage]=useState("");
  const[busy,setBusy]=useState(false);
  const[created,setCreated]=useState<{id:string;code:string}|null>(null);

  const material=useMemo(()=>recipeMaterialCost(recipe,presets,supplies),[recipe,presets,supplies]);
  const manualMaking=useMemo(()=>rows.reduce((sum,row)=>sum+(Number(row.amount)||0),0),[rows]);
  const making=manualMaking+material.total;
  const packagingSupplies=supplies.filter(s=>s.kind!=="material");
  const perPiece=calculatePerPiecePackagingCost(packagingSupplies);
  const core=making+perPiece;
  const single=making+calculateSingleItemParcelEstimate(packagingSupplies,1,true);
  const profit=price-core;
  const margin=price?profit/price*100:0;

  function addColor(){
    setVariants(current=>[...current,{color:"",stock:"0"}]);
  }

  function removeColor(index:number){
    const removed=variants[index]?.color;
    setVariants(current=>current.filter((_,i)=>i!==index));
    if(removed){
      setPhotos(current=>current.map(photo=>photo.assignment===removed?{...photo,assignment:"general"}:photo));
    }
  }

  function addPhoto(){
    setPhotos(current=>[
      ...current,
      {id:Math.max(0,...current.map(photo=>photo.id))+1,assignment:"general"}
    ]);
  }

  async function submit(event:React.FormEvent<HTMLFormElement>){
    event.preventDefault();
    setMessage("");

    const fd=new FormData(event.currentTarget);
    fd.set("name",name);
    fd.set("category",category);
    fd.set("price",String(price));
    fd.set("status",status);
    fd.set("stock",variants.length?"":stock);
    fd.set("description",description);
    fd.set("weightGrams",weight);
    fd.set("dimensionLength",dimensionLength);
    fd.set("dimensionWidth",dimensionWidth);
    fd.set("dimensionHeight",dimensionHeight);
    fd.set("dimensionUnit",dimensionUnit);
    fd.set("materialRecipe",JSON.stringify(recipe));
    fd.set("variants",JSON.stringify(
      variants
        .map(v=>({color:v.color.trim(),stock:v.stock===""?null:Number(v.stock)}))
        .filter(v=>v.color)
    ));
    fd.set("photoAssignments",JSON.stringify(photos.map(photo=>({id:photo.id,assignment:photo.assignment}))));
    fd.set("costRows",JSON.stringify(rows));

    if(!live){
      setCreated({id:"demo-new",code:category==="Phone Charms"?"CLAY-P004":"CLAY-K006"});
      setMessage("Demo product created for this preview. Connect Supabase to save it permanently.");
      return;
    }

    setBusy(true);
    try{
      const response=await fetch("/api/workshop/products",{method:"POST",body:fd});
      const data=await response.json();
      if(!response.ok)throw new Error(data.error||"Could not create product.");
      setCreated(data);
      setMessage(`Created ${data.code}.`);
    }catch(error){
      setMessage(error instanceof Error?error.message:"Could not create product.");
    }finally{
      setBusy(false);
    }
  }

  const usableColors=variants.map(v=>v.color.trim()).filter(Boolean);

  return <form className="product-editor" onSubmit={submit}>
    <section className="work-card">
      <h2>New Product</h2>

      <div className="form-grid two">
        <label>Product name
          <input required value={name} onChange={e=>setName(e.target.value)} placeholder="e.g. Mushroom Cat Keychain"/>
        </label>

        <label>Category
          <select value={category} onChange={e=>setCategory(e.target.value)}>
            <option>Keychains</option>
            <option>Phone Charms</option>
            <option>Trinket Trays</option>
            <option>Desk Calendars</option>
            <option>Crochet</option>
            <option>Other</option>
          </select>
        </label>

        <label>Selling price (TK)
          <input required type="number" min="0" value={price} onChange={e=>setPrice(Number(e.target.value))}/>
        </label>

        <label>Status
          <select value={status} onChange={e=>setStatus(e.target.value as ProductStatus)}>
            <option value="draft">Draft</option>
            <option value="available">Available</option>
            <option value="preorder">Pre-order</option>
            <option value="soldout">Sold Out</option>
            <option value="archived">Archived / Unavailable</option>
          </select>
        </label>

        {!variants.length&&<label>Stock <small>(for products without color variants)</small>
          <input type="number" min="0" value={stock} onChange={e=>setStock(e.target.value)}/>
        </label>}

        <div className="span-two product-dimensions-editor">
          <div>
            <h3>Optional Dimensions</h3>
            <p>Add dimensions only when they are useful to the customer. If left blank, no Dimensions row appears on the product page.</p>
          </div>
          <div className="dimension-input-grid">
            <label>Length
              <input type="number" min="0" step="0.1" value={dimensionLength} onChange={e=>setDimensionLength(e.target.value)} placeholder="e.g. 4.5"/>
            </label>
            <label>Width
              <input type="number" min="0" step="0.1" value={dimensionWidth} onChange={e=>setDimensionWidth(e.target.value)} placeholder="e.g. 3"/>
            </label>
            <label>Height / thickness <small>Optional</small>
              <input type="number" min="0" step="0.1" value={dimensionHeight} onChange={e=>setDimensionHeight(e.target.value)} placeholder="e.g. 1.2"/>
            </label>
            <label>Unit
              <select value={dimensionUnit} onChange={e=>setDimensionUnit(e.target.value as "cm"|"mm")}>
                <option value="cm">cm</option>
                <option value="mm">mm</option>
              </select>
            </label>
          </div>
        </div>

        <label className="span-two">Description
          <textarea required rows={4} value={description} onChange={e=>setDescription(e.target.value)}/>
        </label>
      </div>

      <div className="variant-editor">
        <div className="work-card-head">
          <div><h3>Colors & Live Stock</h3><p>Add only colors you actually sell. Stock is tracked separately for every color.</p></div>
          <button className="button secondary small" type="button" onClick={addColor}>+ Add Color</button>
        </div>

        {variants.length===0&&<p className="soft-note">No colors added. Customers will not see a color selector.</p>}

        {variants.map((variant,index)=><div className="variant-admin-row color-only" key={index}>
          <label>Color name
            <input required value={variant.color} onChange={e=>setVariants(current=>current.map((item,i)=>i===index?{...item,color:e.target.value}:item))} placeholder="Lavender"/>
          </label>
          <label>Stock for this color <small>0 = sold out · blank = unlimited/pre-order</small>
            <input type="number" min="0" value={variant.stock} onChange={e=>setVariants(current=>current.map((item,i)=>i===index?{...item,stock:e.target.value}:item))}/>
          </label>
          <button type="button" className="text-button danger" onClick={()=>removeColor(index)}>Remove color</button>
        </div>)}
      </div>

      <div className="product-photo-assignment">
        <div className="work-card-head">
          <div><h3>Product Photos & Color Coordination</h3><p>Upload each picture separately and tell the Workshop which color it shows. Use General / All Colors for group shots, packaging or detail photos.</p></div>
          <button className="button secondary small" type="button" onClick={addPhoto}>+ Add Photo</button>
        </div>

        {photos.map((photo,index)=><div className="photo-assignment-row" key={photo.id}>
          <label>Picture {index+1}
            <input name={`productPhoto:${photo.id}`} type="file" accept="image/png,image/jpeg,image/webp"/>
          </label>
          <label>This picture shows
            <select value={photo.assignment} onChange={e=>setPhotos(current=>current.map(item=>item.id===photo.id?{...item,assignment:e.target.value}:item))}>
              <option value="general">General / All Colors</option>
              {usableColors.map(color=><option value={color} key={color}>{color}</option>)}
            </select>
          </label>
          {photos.length>1&&<button type="button" className="text-button danger" onClick={()=>setPhotos(current=>current.filter(item=>item.id!==photo.id))}>Remove picture</button>}
        </div>)}
      </div>

      <p className="soft-note">On the shop page, choosing a color jumps to its first linked picture. General photos remain reachable with the gallery arrows and do not change the customer’s selected purchase color. A color with stock 0 stays visible but greyed out and cannot be selected.</p>
      <p className="soft-note">The product code is generated automatically with a 3-digit suffix, such as CLAY-K006 or CLAY-P004.</p>
    </section>

    <section className="work-card">
      <h2>Private Cost & Pricing</h2>

      <div className="private-weight-field">
        <label>Internal finished weight (g) <small>Private. It is not shown on the customer product page.</small>
          <input type="number" min="0" step="0.1" value={weight} onChange={e=>setWeight(e.target.value)}/>
        </label>
      </div>

      <MaterialRecipeEditor value={recipe} onChange={setRecipe} presets={presets} supplies={supplies}/>

      <h3>Other per-piece making costs</h3>
      <p>Use these rows for hardware, paint, glue or another direct making cost. Clay and varnish are calculated from the private Small / Medium / Large charm counts above.</p>

      <div className="cost-rows">
        {rows.map((row,index)=><div className="cost-row-simple" key={index}>
          <input value={row.label} onChange={e=>setRows(current=>current.map((item,i)=>i===index?{...item,label:e.target.value}:item))}/>
          <div className="money-input"><span>TK</span><input type="number" min="0" value={row.amount} onChange={e=>setRows(current=>current.map((item,i)=>i===index?{...item,amount:Number(e.target.value)}:item))}/></div>
          <button type="button" onClick={()=>setRows(current=>current.filter((_,i)=>i!==index))}>×</button>
        </div>)}
      </div>

      <button type="button" className="button secondary" onClick={()=>setRows(current=>[...current,{label:"Other making cost",amount:0,kind:"production"}])}>+ Add Making Cost</button>

      <div className="pricing-summary pricing-summary-v2">
        <div><span>Clay + Varnish</span><b>{money(material.total)}</b></div>
        <div><span>Other Making Costs</span><b>{money(manualMaking)}</b></div>
        <div><span>Making / Product Cost</span><b>{money(making)}</b></div>
        <div><span>Per-piece Packaging</span><b>{money(perPiece)}</b></div>
        <div><span>Core Cost / Piece</span><b>{money(core)}</b></div>
        <div><span>Typical 1-item Parcel Cost</span><b>{money(single)}</b></div>
        <div><span>Selling Price</span><b>{money(price)}</b></div>
        <div><span>Estimated Profit / Piece</span><b>{money(profit)}</b></div>
        <div><span>Estimated Margin</span><b>{margin.toFixed(1)}%</b></div>
      </div>

      <button className="button primary" type="submit" disabled={busy}>{busy?"Creating…":"Create Product"}</button>
      {created&&<a className="button secondary" href={created.id==="demo-new"?"/workshop/products":`/workshop/products/${created.id}`}>Open {created.code}</a>}
      {message&&<p className="soft-note">{message}</p>}
    </section>
  </form>;
}
