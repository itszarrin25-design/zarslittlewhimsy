"use client";

import {useMemo,useState} from "react";
import type {MaterialRecipe,MaterialUsagePreset,PackagingSupply,Product,ProductStatus,ProductVariant} from "@/lib/types";
import {money,productStatusMeta} from "@/lib/format";
import {calculatePerPiecePackagingCost,calculateSingleItemParcelEstimate} from "@/lib/costing";
import {recipeMaterialCost} from "@/lib/material-costing";
import MaterialRecipeEditor from "@/components/workshop/MaterialRecipeEditor";

type V={id?:string;color:string;stock:string;images:string[];mainImage?:string};
type PhotoDraft={id:number;assignment:string};

export default function ProductCostEditor({
  product,
  supplies,
  presets
}:{
  product:Product;
  supplies:PackagingSupply[];
  presets:MaterialUsagePreset[];
}){
  const[name,setName]=useState(product.name);
  const[code,setCode]=useState(product.code);
  const[category,setCategory]=useState(product.category);
  const[description,setDescription]=useState(product.description);
  const[price,setPrice]=useState(product.price);
  const[stock,setStock]=useState(product.stock==null?"":String(product.stock));
  const[weight,setWeight]=useState(product.weightGrams==null?"":String(product.weightGrams));
  const[dimensionLength,setDimensionLength]=useState(product.dimensions?String(product.dimensions.length):"");
  const[dimensionWidth,setDimensionWidth]=useState(product.dimensions?String(product.dimensions.width):"");
  const[dimensionHeight,setDimensionHeight]=useState(product.dimensions?.height==null?"":String(product.dimensions.height));
  const[dimensionUnit,setDimensionUnit]=useState<"cm"|"mm">(product.dimensions?.unit||"cm");
  const[status,setStatus]=useState<ProductStatus>(product.status);
  const[rows,setRows]=useState(
    (product.costBreakdown||[]).filter(
      row=>row.kind!=="pricing_overhead"&&
      row.label!=="Clay + varnish (automatic recipe)"&&
      !(product.materialRecipe&&/^Clay\s*[&/]\s*materials?/i.test(row.label))
    )
  );
  const[recipe,setRecipe]=useState<MaterialRecipe>(product.materialRecipe||{small:0,medium:0,large:0});
  const[variants,setVariants]=useState<V[]>(
    (product.variants||[]).map((variant:ProductVariant)=>({
      id:variant.id,
      color:variant.color,
      stock:variant.stock==null?"":String(variant.stock),
      images:variant.images||[],
      mainImage:variant.mainImage
    }))
  );
  const[photos,setPhotos]=useState<PhotoDraft[]>([{id:1,assignment:"general"}]);
  const[message,setMessage]=useState("");
  const[busy,setBusy]=useState(false);

  const material=useMemo(()=>recipeMaterialCost(recipe,presets,supplies),[recipe,presets,supplies]);
  const manualMaking=useMemo(()=>rows.reduce((sum,row)=>sum+(Number(row.amount)||0),0),[rows]);
  const making=manualMaking+material.total;
  const packagingSupplies=supplies.filter(s=>s.kind!=="material");
  const perPiecePackaging=calculatePerPiecePackagingCost(packagingSupplies);
  const coreCost=making+perPiecePackaging;
  const singleParcel=making+calculateSingleItemParcelEstimate(packagingSupplies,1,true);
  const profit=price-coreCost;
  const margin=price?profit/price*100:0;

  async function saveProduct(){
    setMessage("");

    if(!process.env.NEXT_PUBLIC_SUPABASE_URL){
      setMessage("Saved for this Demo Mode preview. Connect Supabase for permanent changes.");
      return;
    }

    setBusy(true);
    try{
      const form=document.getElementById("product-edit-form") as HTMLFormElement|null;
      const body=form?new FormData(form):new FormData();

      body.set("name",name);
      body.set("code",code);
      body.set("category",category);
      body.set("description",description);
      body.set("price",String(price));
      body.set("status",status);
      body.set("stock",variants.length?"":stock);
      body.set("weightGrams",weight);
      body.set("dimensionLength",dimensionLength);
      body.set("dimensionWidth",dimensionWidth);
      body.set("dimensionHeight",dimensionHeight);
      body.set("dimensionUnit",dimensionUnit);
      body.set("materialRecipe",JSON.stringify(recipe));
      body.set("variants",JSON.stringify(
        variants
          .map(variant=>({
            id:variant.id,
            color:variant.color.trim(),
            stock:variant.stock===""?null:Number(variant.stock),
            existingImages:variant.images,
            mainImage:variant.mainImage
          }))
          .filter(variant=>variant.color)
      ));
      body.set("costRows",JSON.stringify(rows.map(row=>({
        label:row.label,
        amount:Number(row.amount),
        kind:"production"
      }))));
      body.set("photoAssignments",JSON.stringify(photos.map(photo=>({
        id:photo.id,
        assignment:photo.assignment
      }))));

      const response=await fetch(`/api/workshop/products/${product.id}`,{method:"PATCH",body});
      const data=await response.json();
      if(!response.ok)throw new Error(data.error||"Could not save the product.");
      setMessage("Product, dimensions, gallery, color stock and private material/cost recipe saved.");
    }catch(error){
      setMessage(error instanceof Error?error.message:"Could not save the product.");
    }finally{
      setBusy(false);
    }
  }

  return <div className="product-editor">
    <form id="product-edit-form" onSubmit={event=>event.preventDefault()}>
      <section className="work-card">
        <h2>Public product settings</h2>

        <div className="form-grid two">
          <label>Product name
            <input value={name} onChange={e=>setName(e.target.value)}/>
          </label>

          <label>Product code
            <input value={code} onChange={e=>setCode(e.target.value)}/>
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
            <input type="number" min="0" value={price} onChange={e=>setPrice(Number(e.target.value))}/>
          </label>

          {!variants.length&&<label>Stock <small>(for products without color variants)</small>
            <input type="number" min="0" value={stock} onChange={e=>setStock(e.target.value)}/>
          </label>}

          <label>Status
            <select value={status} onChange={e=>setStatus(e.target.value as ProductStatus)}>
              {Object.entries(productStatusMeta).map(([key,value])=><option key={key} value={key}>{value.label}</option>)}
            </select>
          </label>

          <div className="span-two product-dimensions-editor">
            <div>
              <h3>Optional Dimensions</h3>
              <p>Leave these blank when the product does not need public dimensions. The customer page only shows this row when dimensions are saved.</p>
            </div>
            <div className="dimension-input-grid">
              <label>Length
                <input type="number" min="0" step="0.1" value={dimensionLength} onChange={e=>setDimensionLength(e.target.value)}/>
              </label>
              <label>Width
                <input type="number" min="0" step="0.1" value={dimensionWidth} onChange={e=>setDimensionWidth(e.target.value)}/>
              </label>
              <label>Height / thickness <small>Optional</small>
                <input type="number" min="0" step="0.1" value={dimensionHeight} onChange={e=>setDimensionHeight(e.target.value)}/>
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
            <textarea rows={4} value={description} onChange={e=>setDescription(e.target.value)}/>
          </label>
        </div>

        <div className="current-product-gallery">
          <b>Current General / All-color photos</b>
          <div>{(product.images||[]).map((src,index)=><img key={`${src}-${index}`} src={src} alt={`General product ${index+1}`}/>)}</div>
        </div>

        <div className="variant-editor">
          <div className="work-card-head">
            <div><h3>Colors, Photos & Stock</h3><p>Only colors listed here appear to customers. Stock is tracked separately for every color.</p></div>
            <button type="button" className="button secondary small" onClick={()=>setVariants(current=>[...current,{color:"",stock:"0",images:[]}])}>+ Add Color</button>
          </div>

          {variants.length===0&&<p className="soft-note">No color variants. Add one only if customers need to choose a color.</p>}

          {variants.map((variant,index)=><div className="variant-admin-row" key={variant.id||index}>
            <label>Color name
              <input value={variant.color} onChange={e=>setVariants(current=>current.map((item,i)=>i===index?{...item,color:e.target.value}:item))}/>
            </label>
            <label>Stock <small>0 = sold out · blank = unlimited/pre-order</small>
              <input type="number" min="0" value={variant.stock} onChange={e=>setVariants(current=>current.map((item,i)=>i===index?{...item,stock:e.target.value}:item))}/>
            </label>
            <div className="variant-existing-images">
              {variant.images.map((src,imageIndex)=><img key={`${src}-${imageIndex}`} src={src} alt={`${variant.color} ${imageIndex+1}`}/>)}
            </div>
            <button type="button" className="text-button danger" onClick={()=>setVariants(current=>current.filter((_,i)=>i!==index))}>Remove color</button>
          </div>)}
        </div>

        <div className="product-photo-assignment">
          <div className="work-card-head">
            <div><h3>Add Product Photos & Color Coordination</h3><p>For every new picture, choose the color it shows or General / All Colors. Existing pictures keep their current assignments.</p></div>
            <button className="button secondary small" type="button" onClick={()=>setPhotos(current=>[...current,{id:Math.max(0,...current.map(item=>item.id))+1,assignment:"general"}])}>+ Add Photo</button>
          </div>

          {photos.map((photo,index)=><div className="photo-assignment-row" key={photo.id}>
            <label>New picture {index+1}
              <input name={`productPhoto:${photo.id}`} type="file" accept="image/png,image/jpeg,image/webp"/>
            </label>
            <label>This picture shows
              <select value={photo.assignment} onChange={e=>setPhotos(current=>current.map(item=>item.id===photo.id?{...item,assignment:e.target.value}:item))}>
                <option value="general">General / All Colors</option>
                {variants.map(variant=>variant.color.trim()).filter(Boolean).map(color=><option value={color} key={color}>{color}</option>)}
              </select>
            </label>
            {photos.length>1&&<button type="button" className="text-button danger" onClick={()=>setPhotos(current=>current.filter(item=>item.id!==photo.id))}>Remove picture</button>}
          </div>)}
        </div>

        <p className="soft-note">A color with stock 0 remains visible but greyed out. Color buttons jump to linked images; General / All-color images stay in the complete gallery.</p>
      </section>
    </form>

    <section className="work-card">
      <h2>Private Cost & Pricing</h2>

      <div className="private-weight-field">
        <label>Internal finished weight (g) <small>Private. It is not shown on the customer product page.</small>
          <input type="number" min="0" step="0.1" value={weight} onChange={e=>setWeight(e.target.value)}/>
        </label>
      </div>

      <MaterialRecipeEditor value={recipe} onChange={setRecipe} presets={presets} supplies={supplies}/>

      <h3>Other per-piece making costs</h3>

      <div className="cost-rows">
        {rows.map((row,index)=><div key={index} className="cost-row-simple">
          <input value={row.label} onChange={e=>setRows(current=>current.map((item,i)=>i===index?{...item,label:e.target.value}:item))}/>
          <div className="money-input"><span>TK</span><input type="number" min="0" value={row.amount} onChange={e=>setRows(current=>current.map((item,i)=>i===index?{...item,amount:Number(e.target.value)}:item))}/></div>
          <button type="button" onClick={()=>setRows(current=>current.filter((_,i)=>i!==index))}>×</button>
        </div>)}
      </div>

      <button className="button secondary" type="button" onClick={()=>setRows(current=>[...current,{label:"Other making cost",amount:0,kind:"production"}])}>+ Add Making Cost</button>

      <div className="pricing-summary pricing-summary-v2">
        <div><span>Clay + Varnish</span><b>{money(material.total)}</b></div>
        <div><span>Other Making Costs</span><b>{money(manualMaking)}</b></div>
        <div><span>Making / Product Cost</span><b>{money(making)}</b></div>
        <div><span>Per-piece Packaging</span><b>{money(perPiecePackaging)}</b></div>
        <div><span>Core Cost per Piece</span><b>{money(coreCost)}</b></div>
        <div><span>Typical 1-item Parcel Cost</span><b>{money(singleParcel)}</b></div>
        <div><span>Selling Price</span><b>{money(price)}</b></div>
        <div><span>Estimated Profit / Piece</span><b>{money(profit)}</b></div>
        <div><span>Estimated Margin</span><b>{margin.toFixed(1)}%</b></div>
      </div>

      <button className="button primary" onClick={saveProduct} disabled={busy}>{busy?"Saving…":"Save Product & Costs"}</button>
      {message&&<p className="soft-note">{message}</p>}
    </section>
  </div>;
}
