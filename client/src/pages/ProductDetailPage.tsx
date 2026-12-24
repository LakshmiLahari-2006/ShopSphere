import React, { useState, useEffect } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import {
  ChevronRight,
  ShieldCheck,
  Truck,
  RotateCcw,
  Heart,
  ShoppingCart,
  ShoppingBag,
  Zap,
  MapPin,
  Check,
  Share2,
  Tag,
  Clock,
  Sparkles,
  Info,
} from "lucide-react";
import { Product } from "../types";
import { productApi } from "../services/api";
import { ProductGallery } from "../components/product/ProductGallery";
import { VariantSelector } from "../components/product/VariantSelector";
import { RatingStars } from "../components/common/RatingStars";
import { PriceTag } from "../components/common/PriceTag";
import { FrequentlyBoughtTogether } from "../components/product/FrequentlyBoughtTogether";
import { ReviewSection } from "../components/product/ReviewSection";
import { ProductCard } from "../components/product/ProductCard";
import { ProductDetailSkeleton } from "../components/common/LoadingSkeleton";
import { useCartStore } from "../store/cartStore";
import { useWishlistStore } from "../store/wishlistStore";
import { useLocationStore } from "../store/locationStore";
import { useAuthStore } from "../store/authStore";

export const ProductDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();

  const addItem = useCartStore((s) => s.addItem);
  const addToBag = useCartStore((s) => s.addToBag);
  const setBuyNowItem = useCartStore((s) => s.setBuyNowItem);
  const { toggleWishlist, isInWishlist } = useWishlistStore();
  const { city, pincode, openModal: openLocationModal } = useLocationStore();
  const user = useAuthStore((s) => s.user);

  const [product, setProduct] = useState<Product | null>(null);
  const [relatedProducts, setRelatedProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  // Variant States
  const [selectedColor, setSelectedColor] = useState<string>("");
  const [selectedSize, setSelectedSize] = useState<string>("");
  const [quantity, setQuantity] = useState(1);
  const [addedFeedback, setAddedFeedback] = useState(false);

  // Pincode checker inside buy box
  const [checkPincode, setCheckPincode] = useState(pincode);
  const [checkedDeliveryDate, setCheckedDeliveryDate] = useState<string | null>(null);

  useEffect(() => {
    if (!slug) return;
    const fetchProduct = async () => {
      setLoading(true);
      setError(false);
      try {
        const res = await productApi.getProductByIdOrSlug(slug);
        const p = res.product;
        setProduct(p);

        if (p.colors && p.colors.length > 0) {
          setSelectedColor(p.colors[0]);
        }
        if (p.sizes && p.sizes.length > 0) {
          setSelectedSize(p.sizes[0]);
        }
        setQuantity(1);

        // Fetch related products for this item
        const relRes = await productApi.getRelated(p.id, 6);
        setRelatedProducts(relRes.related || []);

        // Track in Recently Viewed in localStorage
        try {
          const viewedRaw = localStorage.getItem("shopsphere_recently_viewed");
          let viewed: Product[] = viewedRaw ? JSON.parse(viewedRaw) : [];
          viewed = [p, ...viewed.filter((item) => item.id !== p.id)].slice(0, 8);
          localStorage.setItem("shopsphere_recently_viewed", JSON.stringify(viewed));
        } catch {
          // ignore
        }
      } catch (err) {
        setError(true);
      } finally {
        setLoading(false);
      }
    };

    fetchProduct();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [slug]);

  if (loading) {
    return <ProductDetailSkeleton />;
  }

  if (error || !product) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center">
        <h2 className="text-2xl font-bold text-slate-900 mb-2">Product Not Found</h2>
        <p className="text-sm text-slate-500 mb-6">
          The item you are looking for may have been removed or is temporarily unavailable.
        </p>
        <Link
          to="/"
          className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-sm"
        >
          Return to ShopSphere Home
        </Link>
      </div>
    );
  }

  const inWishlist = isInWishlist(product.id);

  // Active variant resolution based on color and size selection (Requirement 8)
  const activeVariant =
    product.variants?.find(
      (v) =>
        (!selectedColor || v.color?.toLowerCase() === selectedColor.toLowerCase()) &&
        (!selectedSize || v.size?.toLowerCase() === selectedSize.toLowerCase())
    ) ||
    product.variants?.find(
      (v) => !selectedColor || v.color?.toLowerCase() === selectedColor.toLowerCase()
    );

  const displaySku = activeVariant?.sku || product.sku;
  const displayPrice = activeVariant?.price ?? product.price;
  const displayOriginalPrice = activeVariant?.originalPrice ?? product.originalPrice;
  const displayStock = activeVariant?.stock ?? product.stock;
  const displayDiscount =
    displayOriginalPrice > displayPrice
      ? Math.round(((displayOriginalPrice - displayPrice) / displayOriginalPrice) * 100)
      : product.discountPercent;

  const isOutOfStock = displayStock <= 0;
  const isLowStock = displayStock > 0 && displayStock <= 4;

  const displayImages =
    (selectedColor && product.variantImages && product.variantImages[selectedColor]) ||
    (activeVariant?.images && activeVariant.images.length > 0 ? activeVariant.images : product.images);

  const getProductForCart = () => ({
    ...product,
    sku: displaySku,
    price: displayPrice,
    originalPrice: displayOriginalPrice,
    stock: displayStock,
    thumbnail: displayImages[0] || product.thumbnail,
  });

  const handleAddToBag = () => {
    if (isOutOfStock) return;
    addToBag(getProductForCart(), quantity, selectedColor, selectedSize);
  };

  const handleAddToCart = () => {
    if (isOutOfStock) return;
    const cartProduct = getProductForCart();
    addItem(cartProduct, quantity, selectedColor, selectedSize);
    setAddedFeedback(true);
    setTimeout(() => setAddedFeedback(false), 2000);
  };

  const handleBuyNow = () => {
    if (isOutOfStock) return;
    const cartProduct = getProductForCart();
    setBuyNowItem(cartProduct, quantity, selectedColor, selectedSize);
    const dest = "/checkout?mode=buynow";
    navigate(user ? dest : `/login?redirect=${encodeURIComponent(dest)}`);
  };

  const handleDeliveryCheck = (e: React.FormEvent) => {
    e.preventDefault();
    if (/^\d{6}$/.test(checkPincode)) {
      const days = product.deliveryDays || 2;
      const targetDate = new Date(Date.now() + days * 86400000);
      setCheckedDeliveryDate(
        targetDate.toLocaleDateString("en-IN", { weekday: "short", month: "short", day: "numeric" })
      );
    }
  };

  const formatINR = (val: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(val);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-6">
      {/* Breadcrumbs */}
      <nav className="flex items-center gap-1.5 text-xs text-slate-500 mb-6 overflow-x-auto whitespace-nowrap no-scrollbar">
        <Link to="/" className="hover:text-indigo-600 transition-colors">
          Home
        </Link>
        <ChevronRight className="w-3 h-3 text-slate-400 shrink-0" />
        <Link
          to={`/category/${product.category}`}
          className="hover:text-indigo-600 transition-colors capitalize"
        >
          {product.category.replace(/-/g, " ")}
        </Link>
        <ChevronRight className="w-3 h-3 text-slate-400 shrink-0" />
        <Link
          to={`/category/${product.category}/${product.subcategory}`}
          className="hover:text-indigo-600 transition-colors capitalize"
        >
          {product.subcategory.replace(/-/g, " ")}
        </Link>
        <ChevronRight className="w-3 h-3 text-slate-400 shrink-0" />
        <span className="font-bold text-slate-900 truncate max-w-sm">{product.name}</span>
      </nav>

      {/* 2-Column Editorial Showcase: Side-by-Side Photo Grid (Left 7) + Buy Panel (Right 5) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mb-10 items-start">
        {/* Left Column: Clean Side-by-Side Images (Span 7) */}
        <div className="lg:col-span-7">
          <ProductGallery
            images={displayImages}
            productName={product.name}
            category={product.category}
            subcategory={product.subcategory}
            product={product}
            selectedColor={selectedColor}
          />
        </div>

        {/* Right Column: Clean Buy Box & Quick Specs (Span 5) */}
        <div className="lg:col-span-5 space-y-5 lg:sticky lg:top-28">
          <div className="bg-white rounded-3xl border border-slate-200/80 p-5 sm:p-6 shadow-subtle space-y-4">
            <div>
              <span className="text-xs font-extrabold uppercase tracking-widest text-indigo-600">
                {product.brand}
              </span>
              <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 leading-snug mt-0.5">
                {product.name}
              </h1>
              <div className="flex items-center gap-2.5 mt-2">
                <a
                  href="#customer-reviews"
                  className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 transition-colors"
                >
                  <span>{product.rating.toFixed(1)} ★</span>
                </a>
                <a href="#customer-reviews" className="text-xs text-slate-500 font-medium hover:text-indigo-600">
                  {product.reviewsCount.toLocaleString("en-IN")} reviews
                </a>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100">
              <PriceTag
                price={displayPrice}
                originalPrice={displayOriginalPrice}
                discountPercent={displayDiscount}
                size="lg"
              />
              <p className="text-[11px] text-emerald-700 font-semibold mt-1">
                Inclusive of all taxes • EMI from {formatINR(Math.round(displayPrice / 12))}/mo
              </p>
            </div>

            <VariantSelector
              colors={product.colors}
              sizes={product.sizes}
              selectedColor={selectedColor}
              selectedSize={selectedSize}
              onSelectColor={setSelectedColor}
              onSelectSize={setSelectedSize}
              quantity={quantity}
              maxStock={displayStock}
              onQuantityChange={setQuantity}
            />

            {/* Primary Actions: Add to Bag, Add to Cart & Buy Now */}
            <div className="grid grid-cols-2 gap-2.5 pt-2">
              <button
                onClick={handleAddToBag}
                disabled={isOutOfStock}
                className={`py-3 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-sm ${
                  isOutOfStock
                    ? "bg-slate-100 text-slate-400 cursor-not-allowed"
                    : "bg-indigo-600 hover:bg-indigo-700 text-white active:scale-98"
                }`}
              >
                <ShoppingBag className="w-4 h-4" />
                <span>{isOutOfStock ? "Out of Stock" : "Add to Bag"}</span>
              </button>

              <button
                onClick={handleBuyNow}
                disabled={isOutOfStock}
                className="py-3 bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-xs rounded-xl shadow-md transition-all active:scale-98 disabled:opacity-40 flex items-center justify-center gap-2"
              >
                <Zap className="w-4 h-4 text-amber-400 fill-amber-400" />
                <span>Buy Now</span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                onClick={handleAddToCart}
                disabled={isOutOfStock}
                className={`py-2.5 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 border transition-colors ${
                  addedFeedback
                    ? "bg-emerald-600 text-white border-emerald-600"
                    : "bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border-indigo-200"
                }`}
              >
                {addedFeedback ? <Check className="w-4 h-4" /> : <ShoppingCart className="w-4 h-4" />}
                <span>{addedFeedback ? "Added!" : "Add to Cart"}</span>
              </button>

              <button
                onClick={() => toggleWishlist(product, Boolean(user))}
                className={`py-2.5 rounded-xl border font-bold text-xs flex items-center justify-center gap-1.5 transition-colors ${
                  inWishlist
                    ? "bg-rose-50 text-rose-600 border-rose-200"
                    : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                }`}
              >
                <Heart className={`w-4 h-4 ${inWishlist ? "fill-rose-500 text-rose-500" : ""}`} />
                <span>{inWishlist ? "Wishlisted" : "Wishlist"}</span>
              </button>
            </div>

            {/* Compact Delivery Check */}
            <div className="pt-3 border-t border-slate-100 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-700 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-indigo-600" />
                  Deliver to {city} ({pincode})
                </span>
                <button onClick={openLocationModal} className="text-[11px] text-indigo-600 font-bold hover:underline">
                  Change
                </button>
              </div>
              <form onSubmit={handleDeliveryCheck} className="flex gap-1.5">
                <input
                  type="text"
                  maxLength={6}
                  value={checkPincode}
                  onChange={(e) => setCheckPincode(e.target.value.replace(/\D/g, ""))}
                  placeholder="Enter 6-digit pincode"
                  className="flex-1 px-3 py-1.5 border border-slate-200 rounded-lg text-xs"
                />
                <button type="submit" className="px-3 py-1.5 bg-slate-900 text-white font-bold text-xs rounded-lg">
                  Check
                </button>
              </form>
              {checkedDeliveryDate && (
                <p className="text-[11px] font-semibold text-emerald-700">
                  ✓ Delivery by <b>{checkedDeliveryDate}</b>
                </p>
              )}
            </div>

            {/* Compact Key Details Only (Short — Full Matter Reserved for Reviews!) */}
            <div className="pt-3 border-t border-slate-100 grid grid-cols-2 gap-2 text-[11px]">
              <div className="px-2.5 py-2 rounded-xl bg-slate-50 border border-slate-100">
                <span className="text-slate-400 block">Stock</span>
                <span className={`font-bold ${isOutOfStock ? "text-rose-600" : "text-emerald-700"}`}>
                  {isOutOfStock ? "Out of stock" : isLowStock ? `Only ${displayStock} left` : "In Stock"}
                </span>
              </div>
              <div className="px-2.5 py-2 rounded-xl bg-slate-50 border border-slate-100">
                <span className="text-slate-400 block">Returns</span>
                <span className="font-bold text-slate-800">{product.returnInfo || "7-Day Return"}</span>
              </div>
              {Object.entries(product.specifications || {}).slice(0, 2).map(([k, v]) => (
                <div key={k} className="px-2.5 py-2 rounded-xl bg-slate-50 border border-slate-100">
                  <span className="text-slate-400 block truncate">{k}</span>
                  <span className="font-bold text-slate-800 line-clamp-1">{String(v)}</span>
                </div>
              ))}
            </div>

            {/* Short 1-line trust row */}
            <div className="pt-2 border-t border-slate-100 flex flex-wrap gap-3 text-[11px] text-slate-500">
              <span className="flex items-center gap-1"><ShieldCheck className="w-3.5 h-3.5 text-emerald-600" /> Authentic</span>
              <span className="flex items-center gap-1"><Truck className="w-3.5 h-3.5 text-indigo-600" /> Fast Delivery</span>
              <span className="flex items-center gap-1"><RotateCcw className="w-3.5 h-3.5 text-amber-500" /> Easy Returns</span>
            </div>
          </div>
        </div>
      </div>

      {/* Frequently Bought Together Bundle Widget */}
      {relatedProducts.length > 0 && (
        <FrequentlyBoughtTogether
          mainProduct={product}
          companionProduct={relatedProducts[0]}
        />
      )}

      {/* Customer Reviews & Breakdown Section */}
      <div id="customer-reviews" className="scroll-mt-24">
        <ReviewSection product={product} />
      </div>

      {/* Similar / Related Products Carousel */}
      {relatedProducts.length > 0 && (
        <div className="my-12">
          <div className="flex items-center justify-between mb-5">
            <h3 className="text-xl font-bold text-slate-900">
              Customers Also Viewed
            </h3>
            <Link
              to={`/category/${product.category}`}
              className="text-xs font-bold text-indigo-600 hover:text-indigo-800"
            >
              See All in Category
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {relatedProducts.slice(0, 4).map((rel) => (
              <ProductCard key={rel.id} product={rel} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
