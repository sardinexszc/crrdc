"use client";

export default function ProductsHero() {
  return (
    <section
      id="products"
      className="hero-gradient text-white py-20 md:py-40 flex items-center relative overflow-hidden"
    >
      <div className="container mx-auto px-6 text-center">
        <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold mb-4 leading-tight drop-shadow-md">
          Our{" "}
          <span className="bg-gradient-to-r from-[#fbd502] to-[#fff27c] bg-clip-text text-transparent">
            Products
          </span>
        </h1>

        <p className="text-base sm:text-lg md:text-xl text-gray-100 mb-6 max-w-2xl mx-auto leading-relaxed">
          Discover our range of high-quality agricultural products and solutions for sustainable farming.
        </p>

        <p className="text-base sm:text-lg md:text-xl text-gray-100 mb-6 max-w-2xl mx-auto leading-relaxed">
          Add to cart, checkout, and manage your orders with ease through our user-friendly platform.
          Payment is through our office to get your official receipt and pick-up the products
        </p>

      </div>

      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute bottom-0 left-0 w-40 h-40 bg-[#fbd502]/15 rounded-full blur-3xl"></div>
        <div className="absolute bottom-0 right-0 w-32 h-32 bg-white/8 rounded-full blur-3xl"></div>
        <div className="absolute top-1/2 right-1/4 w-24 h-24 bg-[#fbd502]/20 rounded-full blur-2xl"></div>
        <div className="absolute bottom-1/4 left-1/3 w-16 h-16 bg-white/12 rounded-full blur-xl"></div>
      </div>
    </section>
  );
}