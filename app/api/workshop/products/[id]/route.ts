import {NextResponse} from "next/server";
import {z} from "zod";
import {createAdminClient} from "@/lib/supabase/admin";
import {createClient as createServerClient} from "@/lib/supabase/server";

const AUTO_MATERIAL_LABEL="Clay + varnish (automatic recipe)";

const photoSchema=z.array(z.object({
  id:z.number().int().positive(),
  assignment:z.string().min(1)
}));

const recipeSchema=z.object({
  small:z.number().int().nonnegative(),
  medium:z.number().int().nonnegative(),
  large:z.number().int().nonnegative(),
  useCustom:z.boolean().optional(),
  customClayGrams:z.number().nonnegative().nullable().optional(),
  customVarnishMl:z.number().nonnegative().nullable().optional()
});

const dimensionsSchema=z.object({
  length:z.number().positive(),
  width:z.number().positive(),
  height:z.number().positive().nullable().optional(),
  unit:z.enum(["cm","mm"])
});

const jsonSchema=z.object({
  name:z.string().min(1).optional(),
  code:z.string().min(3).optional(),
  category:z.string().min(1).optional(),
  description:z.string().optional(),
  price:z.number().nonnegative().optional(),
  stock:z.number().int().nonnegative().nullable().optional(),
  weightGrams:z.number().nonnegative().nullable().optional(),
  dimensions:dimensionsSchema.nullable().optional(),
  materialRecipe:recipeSchema.optional(),
  status:z.enum(["available","preorder","soldout","archived","draft"]).optional(),
  costRows:z.array(z.object({
    label:z.string().min(1),
    amount:z.number().nonnegative(),
    kind:z.enum(["production","pricing_overhead"])
  })).optional(),
  variants:z.array(z.object({
    id:z.string().optional(),
    color:z.string().min(1),
    stock:z.number().int().nonnegative().nullable(),
    existingImages:z.array(z.string()).optional(),
    mainImage:z.string().optional()
  })).optional(),
  photoAssignments:photoSchema.optional()
});

async function authorize(){
  const server=await createServerClient();
  const admin=createAdminClient();
  if(!server||!admin)return{admin:null};

  const{data}=await server.auth.getUser();
  if(!data.user)return{admin:null};

  const{data:profile}=await server.from("profiles").select("role").eq("id",data.user.id).maybeSingle();
  return{admin:profile?.role==="admin"?admin:null};
}

function parseFormDimensions(fd:FormData){
  const lengthText=String(fd.get("dimensionLength")||"").trim();
  const widthText=String(fd.get("dimensionWidth")||"").trim();
  const heightText=String(fd.get("dimensionHeight")||"").trim();
  const unit=String(fd.get("dimensionUnit")||"cm").trim();

  const any=lengthText!==""||widthText!==""||heightText!=="";
  if(!any)return null;

  if(lengthText===""||widthText==="")throw new Error("DIMENSIONS");
  if(!["cm","mm"].includes(unit))throw new Error("DIMENSIONS");

  const candidate={
    length:Number(lengthText),
    width:Number(widthText),
    height:heightText===""?null:Number(heightText),
    unit
  };
  const parsed=dimensionsSchema.safeParse(candidate);
  if(!parsed.success)throw new Error("DIMENSIONS");
  return parsed.data;
}

async function upload(
  admin:NonNullable<ReturnType<typeof createAdminClient>>,
  productId:string,
  file:File,
  label:string,
  index:number
){
  if(file.size>6*1024*1024)throw new Error("IMAGE_TOO_LARGE");
  if(!/^image\/(png|jpeg|webp)$/.test(file.type))throw new Error("IMAGE_TYPE");

  const ext=file.type==="image/jpeg"?"jpg":file.type.split("/")[1];
  const safe=label.toLowerCase().replace(/[^a-z0-9]+/g,"-").slice(0,30)||"general";
  const path=`products/${productId}-${safe}-${Date.now()}-${index}.${ext}`;

  const{error}=await admin.storage.from("product-images").upload(
    path,
    await file.arrayBuffer(),
    {contentType:file.type,upsert:false}
  );
  if(error)throw new Error(error.message);

  return admin.storage.from("product-images").getPublicUrl(path).data.publicUrl;
}

async function materialCost(
  admin:NonNullable<ReturnType<typeof createAdminClient>>,
  recipe:z.infer<typeof recipeSchema>
){
  const[{data:presets},{data:supplies}]=await Promise.all([
    admin.from("material_usage_presets").select("clay_grams,varnish_ml,sort_order").eq("active",true).order("sort_order"),
    admin.from("packaging_supplies").select("quantity,total_cost,material_role").eq("active",true).eq("kind","material")
  ]);

  let clay=0;
  let varnish=0;

  if(recipe.useCustom){
    clay=Number(recipe.customClayGrams||0);
    varnish=Number(recipe.customVarnishMl||0);
  }else{
    const counts=[recipe.small,recipe.medium,recipe.large];
    for(let i=0;i<3;i++){
      clay+=Number(presets?.[i]?.clay_grams||0)*counts[i];
      varnish+=Number(presets?.[i]?.varnish_ml||0)*counts[i];
    }
  }

  const claySupply=(supplies||[]).find((item:any)=>item.material_role==="clay");
  const varnishSupply=(supplies||[]).find((item:any)=>item.material_role==="varnish");

  return clay*(claySupply&&Number(claySupply.quantity)>0?Number(claySupply.total_cost)/Number(claySupply.quantity):0)
    +varnish*(varnishSupply&&Number(varnishSupply.quantity)>0?Number(varnishSupply.total_cost)/Number(varnishSupply.quantity):0);
}

export async function PATCH(
  request:Request,
  {params}:{params:Promise<{id:string}>}
){
  const{id}=await params;
  const{admin}=await authorize();
  if(!admin)return NextResponse.json({error:"Admin access required."},{status:403});

  const type=request.headers.get("content-type")||"";
  let payload:z.infer<typeof jsonSchema>;
  let fd:FormData|null=null;

  try{
    if(type.includes("multipart/form-data")){
      fd=await request.formData();

      let costRows:unknown=[];
      let variants:unknown=[];
      let photoAssignments:unknown=[];
      let materialRecipe:unknown;

      try{
        costRows=JSON.parse(String(fd.get("costRows")||"[]"));
        variants=JSON.parse(String(fd.get("variants")||"[]"));
        photoAssignments=JSON.parse(String(fd.get("photoAssignments")||"[]"));
        materialRecipe=JSON.parse(String(fd.get("materialRecipe")||"{}"));
      }catch{
        throw new Error("INVALID");
      }

      const stockText=String(fd.get("stock")||"").trim();
      const weightText=String(fd.get("weightGrams")||"").trim();
      const dimensions=parseFormDimensions(fd);

      const parsed=jsonSchema.safeParse({
        name:String(fd.get("name")||"").trim(),
        code:String(fd.get("code")||"").trim(),
        category:String(fd.get("category")||"").trim(),
        description:String(fd.get("description")||""),
        price:Number(fd.get("price")||0),
        stock:stockText===""?null:Number(stockText),
        weightGrams:weightText===""?null:Number(weightText),
        dimensions,
        materialRecipe,
        status:String(fd.get("status")||"draft"),
        variants,
        photoAssignments,
        costRows
      });

      if(!parsed.success)throw new Error("INVALID");
      payload=parsed.data;
    }else{
      const parsed=jsonSchema.safeParse(await request.json());
      if(!parsed.success)throw new Error("INVALID");
      payload=parsed.data;
    }
  }catch(error){
    const message=error instanceof Error?error.message:"";
    return NextResponse.json({
      error:message==="DIMENSIONS"
        ?"Add both Length and Width with valid positive values, or leave all dimension fields blank."
        :message==="INVALID"
          ?"Invalid product update."
          :message||"Could not read the product update."
    },{status:400});
  }

  const{
    costRows,
    variants,
    photoAssignments,
    weightGrams,
    dimensions,
    materialRecipe,
    ...product
  }=payload;

  if(variants){
    const keys=variants.map(variant=>variant.color.trim().toLowerCase());
    if(new Set(keys).size!==keys.length){
      return NextResponse.json({error:"Each color can only be added once per product."},{status:400});
    }
  }

  const dbProduct:Record<string,unknown>={...product};

  if(weightGrams!==undefined)dbProduct.weight_grams=weightGrams;
  if(dimensions!==undefined){
    dbProduct.dimension_length=dimensions?.length??null;
    dbProduct.dimension_width=dimensions?.width??null;
    dbProduct.dimension_height=dimensions?.height??null;
    dbProduct.dimension_unit=dimensions?.unit??null;
  }
  if(materialRecipe!==undefined)dbProduct.material_recipe=materialRecipe;

  const newGeneralUrls:string[]=[];
  const newVariantUrls=new Map<string,string[]>();

  if(fd&&photoAssignments?.length){
    try{
      const validColors=new Set((variants||[]).map(variant=>variant.color.trim().toLowerCase()));

      for(let i=0;i<photoAssignments.length;i++){
        const row=photoAssignments[i];
        const file=fd.get(`productPhoto:${row.id}`);
        if(!(file instanceof File)||!file.size)continue;

        const assignment=row.assignment.trim();
        const key=assignment.toLowerCase();

        if(key!=="general"&&!validColors.has(key)){
          throw new Error(`Photo ${i+1} is assigned to a color that no longer exists.`);
        }

        const url=await upload(admin,id,file,key==="general"?"general":assignment,i);

        if(key==="general")newGeneralUrls.push(url);
        else newVariantUrls.set(key,[...(newVariantUrls.get(key)||[]),url]);
      }

      if(newGeneralUrls.length){
        const{data:existing}=await admin.from("products").select("image_url,image_urls").eq("id",id).maybeSingle();
        const current=(existing?.image_urls||[]).filter(Boolean);
        const all=[...current,...newGeneralUrls];
        dbProduct.image_urls=all;
        dbProduct.image_url=existing?.image_url||all[0]||null;
      }
    }catch(error){
      const message=error instanceof Error?error.message:"";
      return NextResponse.json({
        error:message==="IMAGE_TOO_LARGE"
          ?"Each product image must be under 6 MB."
          :message==="IMAGE_TYPE"
            ?"Use PNG, JPG or WebP product images."
            :message||"Could not upload product images."
      },{status:400});
    }
  }

  if(variants!==undefined){
    const savedIds:string[]=[];
    const variantRows:{
      id:string;
      product_id:string;
      color:string;
      stock:number|null;
      image_urls:string[];
      main_image_url:string|null;
      sort_order:number;
      active:boolean;
    }[]=[];

    try{
      const{data:allExisting}=await admin
        .from("product_variants")
        .select("id,color,image_urls,main_image_url,active")
        .eq("product_id",id);

      for(let i=0;i<variants.length;i++){
        const variant=variants[i];
        const files=fd
          ?fd.getAll(`variantImages:${i}`).filter((item):item is File=>item instanceof File&&item.size>0)
          :[];

        const uploaded:string[]=[];
        for(let j=0;j<files.length;j++){
          uploaded.push(await upload(admin,id,files[j],variant.color,j));
        }

        const sameColor=(allExisting||[]).find(
          (item:any)=>String(item.color).toLowerCase()===variant.color.trim().toLowerCase()
        );
        const existingImages=variant.existingImages?.length
          ?variant.existingImages
          :((!variant.id&&sameColor?.image_urls)||[]);
        const coordinated=newVariantUrls.get(variant.color.trim().toLowerCase())||[];
        const images=[...existingImages,...uploaded,...coordinated];

        const row={
          product_id:id,
          color:variant.color.trim(),
          stock:variant.stock,
          image_urls:images,
          main_image_url:variant.mainImage||images[0]||null,
          sort_order:i,
          active:true
        };

        const targetId=(sameColor?.id&&sameColor.id!==variant.id)
          ?sameColor.id
          :(variant.id||sameColor?.id);

        if(targetId){
          const{error}=await admin.from("product_variants").update(row).eq("id",targetId).eq("product_id",id);
          if(error)throw new Error(error.message);
          savedIds.push(targetId);

          if(variant.id&&variant.id!==targetId){
            await admin.from("product_variants").update({active:false}).eq("id",variant.id).eq("product_id",id);
          }
        }else{
          const{data,error}=await admin.from("product_variants").insert(row).select("id").single();
          if(error)throw new Error(error.message);
          savedIds.push(data.id);
        }

        variantRows.push({...row,id:savedIds[savedIds.length-1]});
      }

      for(const item of allExisting||[]){
        if(!savedIds.includes((item as any).id)){
          await admin.from("product_variants").update({active:false}).eq("id",(item as any).id);
        }
      }

      dbProduct.colors=variantRows.map(variant=>variant.color);

      if(variantRows.length){
        dbProduct.stock=variantRows.some(variant=>variant.stock===null)
          ?null
          :variantRows.reduce((sum,variant)=>sum+Number(variant.stock||0),0);

        const{data:currentProduct}=await admin.from("products").select("image_url,image_urls").eq("id",id).maybeSingle();
        if(!currentProduct?.image_url){
          const lead=variantRows.find(variant=>variant.main_image_url)?.main_image_url;
          if(lead)dbProduct.image_url=lead;
        }
      }else{
        dbProduct.colors=[];
      }
    }catch(error){
      return NextResponse.json({error:error instanceof Error?error.message:"Could not save color variants."},{status:500});
    }
  }

  if(Object.keys(dbProduct).length){
    const{error}=await admin.from("products").update(dbProduct).eq("id",id);
    if(error)return NextResponse.json({error:error.message},{status:500});
  }

  if(costRows||materialRecipe){
    let manual=costRows;

    if(!manual){
      const{data}=await admin.from("product_cost_rows").select("label,amount,kind").eq("product_id",id).order("sort_order");
      manual=(data||[])
        .filter((row:any)=>row.label!==AUTO_MATERIAL_LABEL)
        .map((row:any)=>({label:row.label,amount:Number(row.amount),kind:row.kind}));
    }

    let recipe=materialRecipe;

    if(!recipe){
      const{data:currentProduct}=await admin.from("products").select("material_recipe").eq("id",id).maybeSingle();
      const parsed=recipeSchema.safeParse(currentProduct?.material_recipe);
      recipe=parsed.success?parsed.data:undefined;
    }

    const auto=recipe?await materialCost(admin,recipe):0;
    const rows=[
      ...(auto>0?[{label:AUTO_MATERIAL_LABEL,amount:auto,kind:"production" as const}]:[]),
      ...(manual||[]).filter(row=>row.label!==AUTO_MATERIAL_LABEL)
    ];

    const deleted=await admin.from("product_cost_rows").delete().eq("product_id",id);
    if(deleted.error)return NextResponse.json({error:deleted.error.message},{status:500});

    if(rows.length){
      const{error}=await admin.from("product_cost_rows").insert(
        rows.map((row,index)=>({
          product_id:id,
          label:row.label,
          amount:row.amount,
          kind:row.kind,
          sort_order:index
        }))
      );
      if(error)return NextResponse.json({error:error.message},{status:500});
    }
  }

  return NextResponse.json({ok:true});
}
