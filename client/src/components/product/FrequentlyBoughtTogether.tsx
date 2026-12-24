import React, { useState } from "react";
import { Link } from "react-router-dom";
import { Plus, Check, ShoppingCart, ExternalLink } from "lucide-react";
import { Product } from "../../types";
import { ImageWithFallback } from "../common/ImageWithFallback";
import { useCartStore } from "../../store/cartStore";

interface FrequentlyBoughtTogetherProps {
  mainProduct: Product;
  companionProduct: Product;
}

export const FrequentlyBoughtTogether: React.FC<FrequentlyBoughtTogetherProps> = ({
  mainProduct,
  companionProduct,
}) => {
  const addItem = useCartStore((s) => s.addItem);
  const [includeCompanion, setIncludeCompanion] = useState(true);
  const [isAdded, setIsAdded] = useState(false);

  const bundleTotal = mainProduct.price + (includeCompanion ? companionProduct.price : 0);
  const originalBundleTotal =
    mainProduct.originalPrice + (includeCompanion ? companionProduct.originalPrice : 0);
  const savings = originalBundleTotal - bundleTotal;

  const handleAddBundle = () => {
    addItem(mainProduct, 1);
    if (includeCompanion) {
      addItem(companionProduct, 1);
    }
    setIsAdded(true);
    setTimeout(() => setIsAdded(false), 2000);
  };

  const formatINR = (val: number) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(val);

  return (
    <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-6 shadow-subtle my-8">
      <h3 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
        <span>Frequently Bought Together</span>
        <span className="text-xs font-semibold bg-indigo-100 text-indigo-800 px-2.5 py-0.5 rounded-full">
          Save {formatINR(savings)}
        </span>
      </h3>

      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        {/* Clickable Product Thumbnails */}
        <div className="flex items-center gap-3">
          <Link
            to={`/product/${mainProduct.slug}`}
            className="group w-24 h-24 rounded-xl bg-white border border-slate-200 hover:border-indigo-400 p-2 overflow-hidden shadow-sm hover:shadow-md shrink-0 block transition-all"
            title={`Open ${mainProduct.name}`}
          >
            <ImageWithFallback
              src={mainProduct.thumbnail || mainProduct.images[0]}
              alt={mainProduct.name}
              category={mainProduct.category}
              subcategory={mainProduct.subcategory}
              productName={mainProduct.name}
              fit="contain"
              className="w-full h-full group-hover:scale-105 transition-transform"
              fallbackText={mainProduct.name}
            />
          </Link>

          <div className="w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center text-slate-600 font-bold shrink-0">
            <Plus className="w-4 h-4" />
          </div>

          <Link
            to={`/product/${companionProduct.slug}`}
            className={`group w-24 h-24 rounded-xl bg-white border p-2 overflow-hidden shadow-sm hover:shadow-md shrink-0 block transition-all ${
              includeCompanion
                ? "border-slate-200 hover:border-indigo-400 opacity-100"
                : "border-dashed border-slate-300 opacity-45 hover:opacity-80"
            }`}
            title={`Open ${companionProduct.name}`}
          >
            <ImageWithFallback
              src={companionProduct.thumbnail || companionProduct.images[0]}
              alt={companionProduct.name}
              category={companionProduct.category}
              subcategory={companionProduct.subcategory}
              productName={companionProduct.name}
              fit="contain"
              className="w-full h-full group-hover:scale-105 transition-transform"
              fallbackText={companionProduct.name}
            />
          </Link>
        </div>

        {/* Checkboxes & Clickable Product Links */}
        <div className="flex-1 space-y-2.5 text-xs">
          <div className="flex items-center gap-2 font-medium text-slate-800">
            <input
              type="checkbox"
              checked={true}
              disabled={true}
              className="rounded text-indigo-600 focus:ring-indigo-500 w-4 h-4 cursor-not-allowed shrink-0"
            />
            <Link
              to={`/product/${mainProduct.slug}`}
              className="line-clamp-1 hover:text-indigo-600 transition-colors"
            >
              <b>This item:</b> {mainProduct.name} (<b>{formatINR(mainProduct.price)}</b>)
            </Link>
          </div>

          <div className="flex items-center gap-2 font-medium text-slate-800">
            <input
              type="checkbox"
              checked={includeCompanion}
              onChange={(e) => setIncludeCompanion(e.target.checked)}
              className="rounded text-indigo-600 focus:ring-indigo-500 w-4 h-4 cursor-pointer shrink-0"
              aria-label={`Include ${companionProduct.name}`}
            />
            <Link
              to={`/product/${companionProduct.slug}`}
              className="line-clamp-1 hover:text-indigo-600 transition-colors inline-flex items-center gap-1"
            >
              <span>
                {companionProduct.name} (<b>{formatINR(companionProduct.price)}</b>)
              </span>
              <ExternalLink className="w-3 h-3 text-slate-400 shrink-0" />
            </Link>
          </div>
        </div>

        {/* Price & Action Button */}
        <div className="w-full md:w-auto flex md:flex-col items-center md:items-end justify-between gap-3 pt-4 md:pt-0 border-t md:border-t-0 border-slate-200">
          <div className="text-right">
            <div className="text-xs text-slate-500">Total Bundle Price:</div>
            <div className="text-xl font-extrabold text-slate-900">{formatINR(bundleTotal)}</div>
          </div>

          <button
            onClick={handleAddBundle}
            className={`px-5 py-2.5 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-sm ${
              isAdded
                ? "bg-emerald-600 text-white"
                : "bg-indigo-600 hover:bg-indigo-700 text-white active:scale-95"
            }`}
          >
            {isAdded ? (
              <>
                <Check className="w-4 h-4" />
                <span>Bundle Added!</span>
              </>
            ) : (
              <>
                <ShoppingCart className="w-4 h-4" />
                <span>Add Both to Cart</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
