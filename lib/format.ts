import type { OrderStatus, ProductStatus } from "./types";
export const money=(n:number)=>`TK ${Number(n||0).toLocaleString("en-BD")}`;
export const productStatusMeta: Record<ProductStatus,{label:string;sub:string}> = {
  available:{label:"Available",sub:"Ready to wander home"},
  preorder:{label:"Pre-order",sub:"Made especially for you"},
  soldout:{label:"Sold Out",sub:"This little one has found a home"},
  archived:{label:"Archived",sub:"Hidden from the shop"},
  draft:{label:"Draft",sub:"Not published yet"},
};
export const orderStatusMeta: Record<OrderStatus,{label:string;sub:string}> = {
  received:{label:"Order Received",sub:"Your order has reached Zar"},
  confirmed:{label:"Confirmed",sub:"Everything is all set"},
  production:{label:"In Production",sub:"Being made with care"},
  ready:{label:"Ready to Pack",sub:"Almost ready for its journey"},
  packed:{label:"Packed",sub:"Tucked safely into its parcel"},
  ready_ship:{label:"Ready to Ship",sub:"Ready for its journey"},
  shipped:{label:"Shipped",sub:"On its way to you"},
  delivered:{label:"Delivered",sub:"Found its new home"},
  cancelled:{label:"Cancelled",sub:"This order was cancelled"},
};
