import { getPublicProducts } from "@/utils/supabase/public-content";
import Header from "../components/common/header";
import Footer from "../components/common/footer";
import ProductsHero from "../components/products/hero";
import Products, { type Product } from "../components/products/products";

// Server-rendered so the product cards are in the first response;
// regenerated at most once a minute.
export const revalidate = 60;

export default async function ProductsPage() {
  const { data, error } = await getPublicProducts<Product>();
  return (
    <main className="flex min-h-screen flex-col bg-canvas">
      <Header />
      <ProductsHero />
      <Products selectedCategory="all" initialProducts={data} initialError={error} />
      <Footer />
    </main>
  );
}
