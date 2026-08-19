export type ProductStatus = "available" | "preorder" | "soldout" | "archived" | "draft";
export type ProductReview = { id:string; name:string; rating:number; comment:string; date:string };
export type ProductVariant = { id?:string; color:string; stock:number|null; images:string[]; mainImage?:string; active?:boolean };
export type MaterialRecipe = { small:number; medium:number; large:number; useCustom?:boolean; customClayGrams?:number|null; customVarnishMl?:number|null };
export type ProductDimensions = { length:number; width:number; height?:number; unit:"cm"|"mm" };
export type Product = {
  id: string; slug: string; code: string; name: string; category: string; price: number;
  status: ProductStatus; description: string; image?: string; images?: string[]; colors?: string[]; selectedColor?: string; stock?: number;
  variants?: ProductVariant[];
  reviews?: ProductReview[];
  weightGrams?: number;
  dimensions?: ProductDimensions;
  materialRecipe?: MaterialRecipe;
  costBreakdown?: { label: string; amount: number; kind?: "production" | "pricing_overhead" }[];
};
export type OrderStatus = "received" | "confirmed" | "production" | "ready" | "packed" | "ready_ship" | "shipped" | "delivered" | "cancelled";
export type DemoOrder = {
  id: string; source: "WEB"|"IG"|"FB"|"UNI"|"OTH"; customerId: string; customerName: string;
  phone: string; email?: string; address?: string; zone?: "inside"|"outside"; date: string; status: OrderStatus;
  paymentMethod: "COD"|"bKash"|"Cash"; paymentStatus: "unpaid"|"verification"|"paid";
  shippingMode: "together"|"separate"; containsPreorder?: boolean; items: { productId:string; code:string; name:string; qty:number; price:number; cost:number; selectedColor?:string }[];
  deliveryCharge: number; extraDeliveryCharge?: number; packagingCost?: number; packagingUsage?:Record<string,number>; stickerCount: number; demo?: boolean;
  courierName?: string; trackingNumber?: string; extrasRecordedAt?: string;
};
export type CustomerCard = { cardId:string; series:string; size:number; progress:number; completed:boolean; issuedAt?:string; completedAt?:string };
export type Customer = {
  id:string; name:string; phone?:string; email?:string; instagram?:string; cardId?:string; cardSeries?:string;
  cardSize?:number; stickerProgress:number; cards?:CustomerCard[]; orderIds:string[]; giftHistory:{name:string; orderId:string; date:string; type:string; productCode?:string}[];
  stickerHistory?:{name:string; code?:string; orderId?:string; date?:string; cardId?:string}[];
  notes?:string;
};
export type MessageDeliveryState = "delivered"|"read";
export type CustomMessage = {id:string;from:"customer"|"zar";text:string;time:string;status?:MessageDeliveryState};
export type CustomRequest = {
  id:string; customerId?:string; customerName:string; email:string; instagram?:string; productType:string; quantity:number;
  theme:string; colors:string; budget?:string; neededBy?:string; notes?:string; status:"new"|"reviewing"|"info_needed"|"quote_sent"|"accepted"|"declined"|"converted";
  agreedDetails?:string; makerNotes?:string; tasks?:{text:string;done:boolean}[]; unread?:number;
  messages:CustomMessage[];
  references?:{name:string;url:string}[]; quote?:number;
};
export type PrivateGiftTier = { id: string; tier: 1|2|3; threshold: number; giftNote: string; active: boolean };
export type StickerDesign = { code:string; name:string; position:number; image?:string };
export type StickerSeries = { id:string; number:string; name:string; size:number; frontImage?:string; designs:StickerDesign[] };
export type SupplyKind = "print" | "small_package" | "outer_package" | "insert" | "material" | "other";
export type SupplyUnit = "piece"|"g"|"ml";
export type MaterialRole = "clay"|"varnish"|null;
export type PackagingSupply = { id:string; name:string; kind:SupplyKind; quantity:number; totalCost:number; capacity?:number; active?:boolean; packCount?:number; piecesPerPack?:number; costPerPack?:number; unit?:SupplyUnit; materialRole?:MaterialRole };
export type CostingBasis = "per_item"|"per_order"|"per_parcel"|"reward_earned"|"card_needed"|"outer_fit"|"manual";
export type CostingRule = { id:string; supplyId:string; basis:CostingBasis; quantity:number; active:boolean };
export type MaterialUsagePreset = { id:string; name:string; clayGrams:number; varnishMl:number; sortOrder:number; active?:boolean };
export type ExpenseKind = "direct_supply"|"operating"|"equipment";
export type ExpenseRecord = {id:string;date:string;category:string;description:string;amount:number;kind:ExpenseKind};

export type BusinessIdeaStatus = "idea"|"planned"|"in_progress"|"done";
export type BusinessIdea = {id:string;title:string;body:string;status:BusinessIdeaStatus;createdAt:string;updatedAt:string};
