import PageHero from "../common/page-hero";

export default function ProductsHero() {
  return (
    <div id="products">
      <PageHero
        title={
          <>
            Our <span className="text-gold-400">Products</span>
          </>
        }
        description="Discover our range of high-quality agricultural products and solutions for sustainable farming."
      />
    </div>
  );
}
