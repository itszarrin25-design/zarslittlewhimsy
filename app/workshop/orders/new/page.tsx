import ManualOrderForm from "@/components/workshop/ManualOrderForm";
import { getAdminProducts } from "@/lib/server/live-data";
export default async function NewManualOrder(){const products=await getAdminProducts();return <><div className="workshop-page-head"><span className="eyebrow">Add a sale from somewhere else</span><h1>New Manual Order</h1><p>Use this for Instagram, Facebook, university / in-person, or other sales. The order gets the matching source prefix automatically.</p></div><ManualOrderForm products={products}/></>}
