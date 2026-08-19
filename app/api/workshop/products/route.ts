import {NextResponse} from "next/server";
import {z} from "zod";
import {createAdminClient} from "@/lib/supabase/admin";
import {createClient as createServerClient} from "@/lib/supabase/server";

const AUTO_MATERIAL_LABEL="Clay + varnish (automatic recipe)";

async function adminClient(){
  const server=await createServerClient();
  const admin=createAdminClient();
  if(!server||!admin)return null;

  const{data}=await server.auth.getUser();
  if(!data.user)return null;

  const{data:profile}=await server.from("profiles").select("role").eq("id",data.user.id).maybeSingle();
  return profile?.role==="admin"?admin:null;
}

const photoSchema=z.array(z.object({
  id:z.number().int().positive(),
  assignment:z.string().min(1)
}));

const rowSchema=z.array(z.object({
  label:z.string().min(1),
  amount:z.number().nonnegative(),
  kind:z.enum(["production","pricing_overhead"])
}));

const variantSchema=z.array(z.object({
  color:z.string().min(1),
  stock:z.number().int().nonnegative().nullable()
}));

const recipeSchema=z.object({
  small:z.number().int().nonnegative(),
  medium:z.number().int().nonnegative(),
  large:z.number().int().nonnegative(),
  useCustom:z.boolean().optional(),
  customClayGrams:z.number().nonnegative().nullable().optional(),
  customVarnishMl:z.number().nonnegative().nullable().optional()
});

function prefixFor(category:string){
  if(category==="Phone Charms")return"CLAY-P";
  if(category==="Keychains")return"CLAY-K";
  if(category==="Trinket Trays")return"TRAY-";
  if(category==="Desk Calendars")return"CAL-";
  if(category==="Crochet")return"CRO-";
  return"ITEM-";
}

function slugify(value:string){
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g,"-")
    .replace(/(^-|-$)/g,"")
    .slice(0,70)||`item-${Date.now()}`;
}

function parseDimensions(fd:FormData){
  const lengthText=String(fd.get("dimensionLength")||"").trim();
  const widthText=String(fd.get("dimensionWidth")||"").trim();
  const heightText=String(fd.get("dimensionHeight")||"").trim();
  const unit=String(fd.get("dimensionUnit")||"cm").trim();

  const any=lengthText!==""||widthText!==""||heightText!=="";
  if(!any)return null;

  if(lengthText===""||widthText===""){
    throw new Error("Add both Length and Width, or leave all dimension fields blank.");
  }
  if(!["cm","mm"].includes(unit)){
    throw new Error("Choose cm or mm for product dimensions.");
  }

  const length=Number(lengthText);
  const width=Number(widthText);
  const height=heightText===""?null:Number(heightText);

  if(!Number.isFinite(length)||length<=0||!Number.isFinite(width)||width<=0||(height!==null&&(!Number.isFinite(height)||height<=0))){
    throw new Error("Product dimensions must be greater than zero.");
  }

  return {length,width,height,unit};
}

async function upload(
  admin:NonNullable<ReturnType<typeof createAdminClient>>,
  code:string,
  file:File,
  label:string,
  index:number
){
  if(file.size>6*1024*1024)throw new Error("Each product image must be under 6 MB.");
  if(!/^image\/(png|jpeg|webp)$/.test(file.type))throw new Error("Use PNG, JPG or WebP product images.");

  const ext=file.type==="image/jpeg"?"jpg":file.type.split("/")[1];
  const safe=label.toLowerCase().replace(/[^a-z0-9]+/g,"-").slice(0,30)||"general";
  const path=`${code.toLowerCase()}-${safe}-${Date.now()}-${index}.${ext}`;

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
  const clayUnit=claySupply&&Number(claySupply.quantity)>0?Number(claySupply.total_cost)/Number(claySupply.quantity):0;
  const varnishUnit=varnishSupply&&Number(varnishSupply.quantity)>0?Number(varnishSupply.total_cost)/Number(varnishSupply.quantity):0;

  return clay*clayUnit+varnish*varnishUnit;
}

export async function POST(request:Request){
  const admin=await adminClient();
  if(!admin)return NextResponse.json({error:"Admin access required."},{status:403});

  const fd=await request.formData();
  const name=String(fd.get("name")||"").trim();
  const category=String(fd.get("category")||"").trim();
  const description=String(fd.get("description")||"").trim();
  const status=String(fd.get("status")||"draft");
  const price=Number(fd.get("price")||0);
  const stockRaw=String(fd.get("stock")||"").trim();
  const weightRaw=String(fd.get("weightGrams")||"").trim();

  if(!name||!category||!description||price<0||!["available","preorder","soldout","archived","draft"].includes(status)){
    return NextResponse.json({error:"Check the product details."},{status:400});
  }

  let dimensions:ReturnType<typeof parseDimensions>;
  try{
    dimensions=parseDimensions(fd);
  }catch(error){
    return NextResponse.json({error:error instanceof Error?error.message:"Check the product dimensions."},{status:400});
  }

  let costRows:unknown=[];
  let variantsRaw:unknown=[];
  let photosRaw:unknown=[];
  let recipeRaw:unknown={small:0,medium:0,large:0};

  try{
    costRows=JSON.parse(String(fd.get("costRows")||"[]"));
    variantsRaw=JSON.parse(String(fd.get("variants")||"[]"));
    photosRaw=JSON.parse(String(fd.get("photoAssignments")||"[]"));
    recipeRaw=JSON.parse(String(fd.get("materialRecipe")||"{}"));
  }catch{}

  const parsedRows=rowSchema.safeParse(costRows);
  const parsedVariants=variantSchema.safeParse(variantsRaw);
  const parsedPhotos=photoSchema.safeParse(photosRaw);
  const parsedRecipe=recipeSchema.safeParse(recipeRaw);

  if(!parsedRows.success||!parsedVariants.success||!parsedPhotos.success||!parsedRecipe.success){
    return NextResponse.json({error:"Check the private cost rows, material recipe, photo assignments or color variants."},{status:400});
  }

  const colorKeys=parsedVariants.data.map(variant=>variant.color.trim().toLowerCase());
  if(new Set(colorKeys).size!==colorKeys.length){
    return NextResponse.json({error:"Each color can only be added once per product."},{status:400});
  }

  const prefix=prefixFor(category);
  const{data:codes}=await admin.from("products").select("code").like("code",`${prefix}%`);
  let max=0;
  for(const row of codes||[]){
    const match=String(row.code).match(/(\d{3})$/);
    if(match)max=Math.max(max,Number(match[1]));
  }

  const code=`${prefix}${String(max+1).padStart(3,"0")}`;
  let slug=slugify(name);
  const{data:existing}=await admin.from("products").select("id").eq("slug",slug).maybeSingle();
  if(existing)slug=`${slug}-${String(max+1).padStart(3,"0")}`;

  const generalUrls:string[]=[];
  const variants:{color:string;stock:number|null;images:string[]}[]=parsedVariants.data.map(variant=>({...variant,images:[]}));

  try{
    for(let i=0;i<parsedPhotos.data.length;i++){
      const row=parsedPhotos.data[i];
      const file=fd.get(`productPhoto:${row.id}`);
      if(!(file instanceof File)||!file.size)continue;

      const assignment=row.assignment.trim();
      const known=assignment==="general"
        ?null
        :variants.find(variant=>variant.color.toLowerCase()===assignment.toLowerCase());

      if(assignment!=="general"&&!known){
        throw new Error(`Photo ${i+1} is assigned to a color that no longer exists.`);
      }

      const url=await upload(admin,code,file,assignment==="general"?"general":assignment,i);
      if(assignment==="general")generalUrls.push(url);
      else known!.images.push(url);
    }
  }catch(error){
    return NextResponse.json({error:error instanceof Error?error.message:"Could not upload product images."},{status:400});
  }

  let overallStock:number|null=stockRaw===""?null:Number(stockRaw);
  if(variants.length){
    overallStock=variants.some(variant=>variant.stock===null)
      ?null
      :variants.reduce((sum,variant)=>sum+Number(variant.stock||0),0);
  }

  const colors=variants.map(variant=>variant.color);
  const lead=generalUrls[0]||variants.find(variant=>variant.images.length)?.images[0]||null;

  const{data:product,error}=await admin.from("products").insert({
    code,
    slug,
    name,
    category,
    description,
    price,
    status,
    stock:overallStock,
    image_url:lead,
    image_urls:generalUrls,
    colors,
    weight_grams:weightRaw===""?null:Number(weightRaw),
    dimension_length:dimensions?.length??null,
    dimension_width:dimensions?.width??null,
    dimension_height:dimensions?.height??null,
    dimension_unit:dimensions?.unit??null,
    material_recipe:parsedRecipe.data
  }).select("id,code").single();

  if(error)return NextResponse.json({error:error.message},{status:500});

  const autoMaterial=await materialCost(admin,parsedRecipe.data);
  const rows=[
    ...(autoMaterial>0?[{label:AUTO_MATERIAL_LABEL,amount:autoMaterial,kind:"production" as const}]:[]),
    ...parsedRows.data.filter(row=>row.label!==AUTO_MATERIAL_LABEL)
  ];

  if(rows.length){
    const{error:costError}=await admin.from("product_cost_rows").insert(
      rows.map((row,index)=>({
        product_id:product.id,
        label:row.label,
        amount:row.amount,
        kind:row.kind,
        sort_order:index
      }))
    );
    if(costError)return NextResponse.json({error:costError.message},{status:500});
  }

  if(variants.length){
    const{error:variantError}=await admin.from("product_variants").insert(
      variants.map((variant,index)=>({
        product_id:product.id,
        color:variant.color,
        stock:variant.stock,
        image_urls:variant.images,
        main_image_url:variant.images[0]||null,
        sort_order:index,
        active:true
      }))
    );
    if(variantError)return NextResponse.json({error:variantError.message},{status:500});
  }

  return NextResponse.json({id:product.id,code:product.code});
}
