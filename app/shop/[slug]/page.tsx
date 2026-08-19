import PublicShell from "@/components/PublicShell";
import { notFound } from "next/navigation";
import ProductGallery from "@/components/ProductGallery";
import ProductReviews from "@/components/ProductReviews";
import SimilarProductCard from "@/components/SimilarProductCard";
import ProductActions from "@/components/basket/ProductActions";
import { getPublicProduct, getPublicProducts } from "@/lib/server/live-data";
import { money, productStatusMeta } from "@/lib/format";
import { siteConfig } from "@/lib/site-config";

function formatMeasure(value:number){
  return Number.isInteger(value)?String(value):String(Number(value.toFixed(2)));
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [product, products] = await Promise.all([getPublicProduct(slug), getPublicProducts()]);
  if (!product || product.status === "archived" || product.status === "draft") notFound();

  const meta = productStatusMeta[product.status];
  const similar = products
    .filter(x => x.id !== product.id && x.category === product.category && x.status !== "archived" && x.status !== "draft")
    .slice(0, 4);
  const images=product.images?.length?product.images:[product.image||"/products/mushroom.svg"];
  const dimensionText=product.dimensions
    ? [
        formatMeasure(product.dimensions.length),
        formatMeasure(product.dimensions.width),
        product.dimensions.height==null?null:formatMeasure(product.dimensions.height)
      ].filter((value):value is string=>value!==null).join(" × ")+` ${product.dimensions.unit}`
    : null;

  return <PublicShell>
    <section className="product-detail shell compact-product-detail">
      <ProductGallery images={images} name={product.name} variants={product.variants||[]}/>
      <div className="product-info">
        <span className="eyebrow">{product.category} · {product.code}</span>
        <h1>{product.name}</h1>
        <div className="product-price">{money(product.price)}</div>
        <div className={`status-chip large ${product.status}`}>
          <b>{meta.label}</b>
          <small>{meta.sub}</small>
        </div>
        <p className="product-desc">{product.description}</p>

        {product.status === "available" && <div className="info-line"><b>Estimated Delivery</b><span>{siteConfig.timelines.availableDelivery}</span></div>}
        {product.status === "preorder" && <div className="info-line"><b>Estimated Making Time</b><span>{siteConfig.timelines.preorderMaking}</span></div>}
        {dimensionText&&<div className="info-line"><b>Dimensions</b><span>{dimensionText}</span></div>}

        <ProductActions product={product}/>
        <p className="handmade-note">Handmade pieces may have small variations. Those little differences are part of the piece.</p>

        {product.status === "available" && <div className="similar-custom-link">
          <b>Want something similar made just for you?</b>
          <a href="/custom">Request a Custom Piece →</a>
          <small>Custom pieces usually take 10–14 days to make.</small>
        </div>}
      </div>
    </section>

    {similar.length > 0 && <section className="section shell similar-section">
      <div className="section-heading"><div><span className="eyebrow">A few nearby little things</span><h2>Similar Whimsies</h2></div></div>
      <div className="similar-mini-grid">{similar.map(x => <SimilarProductCard key={x.id} product={x}/>)}</div>
    </section>}

    <section className="section shell">
      <ProductReviews productId={product.id} initial={product.reviews||[]}/>
    </section>
  </PublicShell>;
}
