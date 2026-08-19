import {NextResponse} from "next/server";
import {z} from "zod";
import {createAdminClient} from "@/lib/supabase/admin";
import {createClient as createServerClient} from "@/lib/supabase/server";

async function adminClient(){const server=await createServerClient();const admin=createAdminClient();if(!server||!admin)return null;const{data}=await server.auth.getUser();if(!data.user)return null;const{data:p}=await server.from("profiles").select("role").eq("id",data.user.id).maybeSingle();return p?.role==="admin"?admin:null;}
const designSchema=z.array(z.object({code:z.string().min(1),name:z.string().min(1),position:z.number().int().min(1).max(20)})).min(1).max(20);

async function uploadImage(admin:NonNullable<ReturnType<typeof createAdminClient>>,file:File,path:string,maxMb:number){if(file.size>maxMb*1024*1024)throw new Error(`Image is too large. Maximum size is ${maxMb} MB.`);const{error}=await admin.storage.from("product-images").upload(path,await file.arrayBuffer(),{contentType:file.type||"image/png",upsert:false});if(error)throw new Error(error.message);return admin.storage.from("product-images").getPublicUrl(path).data.publicUrl;}

export async function POST(request:Request){
 const admin=await adminClient();if(!admin)return NextResponse.json({error:"Admin access required."},{status:403});
 const fd=await request.formData();const name=String(fd.get("name")||"").trim(),seriesNumber=String(fd.get("seriesNumber")||"").trim();let raw:unknown=[];try{raw=JSON.parse(String(fd.get("designs")||"[]"))}catch{}
 const parsed=z.object({name:z.string().min(1),seriesNumber:z.string().regex(/^\d{2}$/),designs:designSchema}).safeParse({name,seriesNumber,designs:raw});if(!parsed.success)return NextResponse.json({error:"Add a 2-digit series number and between 1 and 20 sticker designs."},{status:400});
 const x=parsed.data,positions=x.designs.map(d=>d.position).sort((a,b)=>a-b);if(positions.some((n,i)=>n!==i+1))return NextResponse.json({error:"Sticker positions must be consecutive starting from 1."},{status:400});
 const cardFront=fd.get("cardFront");if(!(cardFront instanceof File)||cardFront.size<1)return NextResponse.json({error:"Add the front image of the physical sticker card."},{status:400});
 let frontImageUrl:string;try{const ext=(cardFront.name.split(".").pop()||"png").toLowerCase();frontImageUrl=await uploadImage(admin,cardFront,`sticker-series/${x.seriesNumber}/card-front-${Date.now()}.${ext}`,8)}catch(error){return NextResponse.json({error:error instanceof Error?error.message:"Could not upload the card-front image."},{status:500})}
 const{data:s,error}=await admin.from("sticker_series").insert({series_number:x.seriesNumber,name:x.name,size:x.designs.length,front_image_url:frontImageUrl,active:true}).select("id").single();if(error)return NextResponse.json({error:error.message},{status:500});
 const rows=[] as Array<{series_id:string;code:string;name:string;position:number;image_url:string|null}>;
 for(let i=0;i<x.designs.length;i++){const d=x.designs[i];let imageUrl:string|null=null;const file=fd.get(`image${i+1}`);if(file instanceof File&&file.size>0){if(file.size>5*1024*1024)return NextResponse.json({error:`Sticker #${i+1} image is too large.`},{status:400});try{const ext=(file.name.split(".").pop()||"png").toLowerCase();imageUrl=await uploadImage(admin,file,`sticker-series/${x.seriesNumber}/${Date.now()}-${i+1}.${ext}`,5)}catch(error){return NextResponse.json({error:error instanceof Error?error.message:`Could not upload sticker #${i+1}.`},{status:500})}}rows.push({series_id:s.id,code:d.code,name:d.name,position:d.position,image_url:imageUrl})}
 const{error:de}=await admin.from("sticker_designs").insert(rows);if(de)return NextResponse.json({error:de.message},{status:500});return NextResponse.json({ok:true,size:x.designs.length});
}
