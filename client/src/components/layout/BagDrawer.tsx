import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  X,
  ShoppingBag,
  Trash2,
  Plus,
  Minus,
  Bookmark,
  ArrowRight,
  Truck,
  Tag,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { useCartStore } from "../../store/cartStore";
import { useAuthStore } from "../../store/authStore";
import { ImageWithFallback } from "../common/ImageWithFallback";

export const BagDrawer: React.FC = () => {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const {
    items,
    savedForLater,
    appliedCoupon,
    couponError,
    isBagOpen,
    closeBag,
    updateQuantity,
    removeItem,
    saveForLater,
    moveToCart,
    applyCoupon,
    removeCoupon,
    getSubtotal,
    getDiscount,
    getDeliveryFee,
    getCouponDiscount,
    getGrandTotal,
    getItemCount,
  } = useCartStore();

  const [applyingCode, setApplyingCode] = useState<string | null>(null);

  useEffect(() => {
    if (!isBagOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeBag();
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isBagOpen, closeBag]);

  if (!isBagOpen) return null;

  const subtotal = getSubtotal();
  const discount = getDiscount();
  const deliveryFee = getDeliveryFee();
  const couponDiscount = getCouponDiscount();
  const grandTotal = getGrandTotal();
  const itemCount = getItemCount();

  const freeThreshold = 499;
  const remaining = Math.max(0, freeThreshold - subtotal);
  const progress = Math.min(100, (subtotal / freeThreshold) * 100);

  const handleQuickCoupon = async (code: string) => {
    setApplyingCode(code);
    await applyCoupon(code);
    setApplyingCode(null);
  };

  const handleCheckout = () => {
    useCartStore.getState().clearBuyNowItem();
    closeBag();
    navigate(user ? "/checkout" : "/login?redirect=/checkout");
  };

  const handleViewCart = () => {
    closeBag();
    navigate("/cart");
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping Bag Drawer"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-950/55 backdrop-blur-sm transition-opacity"
        onClick={closeBag}
      />

      {/* Drawer Panel */}
      <aside className="relative w-full max-w-md bg-white h-full shadow-2xl flex flex-col z-10 border-l border-slate-200 animate-slide-in-right">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-sm">
              <ShoppingBag className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-slate-900 leading-tight">
                Your Bag
              </h2>
              <p className="text-[11px] text-slate-500 font-medium">
                {itemCount} {itemCount === 1 ? "item" : "items"} • Synced with Cart
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={closeBag}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 transition-colors"
            aria-label="Close bag drawer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Free Delivery Progress */}
        {items.length > 0 && (
          <div className="px-5 py-3 bg-indigo-50/50 border-b border-indigo-100">
            <div className="flex items-center justify-between text-[11px] font-semibold mb-1.5">
              <span className="flex items-center gap-1.5 text-slate-700">
                <Truck className="w-3.5 h-3.5 text-indigo-600" />
                {remaining === 0 ? (
                  <span className="text-emerald-700 font-bold">
                    FREE Standard Delivery unlocked!
                  </span>
                ) : (
                  <span>
                    Add <b className="text-indigo-700">₹{remaining.toLocaleString("en-IN")}</b> for FREE Delivery
                  </span>
                )}
              </span>
              <span className="text-slate-400">{Math.round(progress)}%</span>
            </div>
            <div className="w-full h-1.5 bg-white rounded-full overflow-hidden border border-indigo-100">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  remaining === 0
                    ? "bg-emerald-500"
                    : "bg-gradient-to-r from-indigo-500 to-violet-500"
                }`}
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        )}

        {/* Scrollable Items Area */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
          {items.length === 0 ? (
            <div className="py-12 text-center space-y-4">
              <div className="w-16 h-16 rounded-2xl bg-indigo-50 text-indigo-500 flex items-center justify-center mx-auto">
                <ShoppingBag className="w-8 h-8" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 text-base">Your Bag is empty</h3>
                <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto">
                  Explore 1,100+ unique products across 11 categories and add favorites to your Bag or Cart.
                </p>
              </div>
              <div className="flex flex-wrap justify-center gap-2 pt-2">
                {[
                  { label: "Mobiles", to: "/category/mobiles" },
                  { label: "Books", to: "/category/books" },
                  { label: "Beauty", to: "/category/beauty" },
                  { label: "Deals", to: "/deals" },
                ].map((link) => (
                  <Link
                    key={link.to}
                    to={link.to}
                    onClick={closeBag}
                    className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-indigo-100 hover:text-indigo-700 text-xs font-bold text-slate-700 transition-colors"
                  >
                    {link.label}
                  </Link>
                ))}
              </div>
            </div>
          ) : (
            items.map((item) => {
              const key = `${item.productId}-${item.selectedColor || ""}-${item.selectedSize || ""}`;
              return (
                <div
                  key={key}
                  className="p-3 rounded-2xl border border-slate-200/80 bg-white hover:border-indigo-200 transition-colors flex gap-3"
                >
                  <Link
                    to={`/product/${item.product.slug}`}
                    onClick={closeBag}
                    className="w-16 h-16 shrink-0 rounded-xl bg-slate-50 border border-slate-100 overflow-hidden p-1.5"
                  >
                    <ImageWithFallback
                      src={item.product.thumbnail || item.product.images[0]}
                      alt={item.product.name}
                      category={item.product.category}
                      subcategory={item.product.subcategory}
                      productName={item.product.name}
                      fit="contain"
                      className="w-full h-full"
                    />
                  </Link>

                  <div className="flex-1 min-w-0">
                    <Link
                      to={`/product/${item.product.slug}`}
                      onClick={closeBag}
                      className="text-xs font-bold text-slate-900 hover:text-indigo-600 line-clamp-2 leading-snug"
                    >
                      {item.product.name}
                    </Link>

                    {(item.selectedColor || item.selectedSize) && (
                      <div className="flex flex-wrap gap-1 mt-1">
                        {item.selectedColor && (
                          <span className="text-[10px] font-medium bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded">
                            {item.selectedColor}
                          </span>
                        )}
                        {item.selectedSize && (
                          <span className="text-[10px] font-medium bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded">
                            {item.selectedSize}
                          </span>
                        )}
                      </div>
                    )}

                    <div className="flex items-center justify-between mt-2">
                      <span className="text-sm font-extrabold text-slate-900">
                        ₹{(item.product.price * item.quantity).toLocaleString("en-IN")}
                      </span>

                      <div className="flex items-center gap-1 border border-slate-200 rounded-lg bg-slate-50">
                        <button
                          type="button"
                          onClick={() =>
                            updateQuantity(
                              item.productId,
                              item.quantity - 1,
                              item.selectedColor,
                              item.selectedSize
                            )
                          }
                          className="p-1 text-slate-600 hover:text-slate-900 hover:bg-slate-200 rounded-l-lg transition-colors"
                          aria-label="Decrease quantity"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="px-2 text-[11px] font-bold text-slate-900">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          disabled={item.quantity >= item.product.stock}
                          onClick={() =>
                            updateQuantity(
                              item.productId,
                              item.quantity + 1,
                              item.selectedColor,
                              item.selectedSize
                            )
                          }
                          className="p-1 text-slate-600 hover:text-slate-900 hover:bg-slate-200 rounded-r-lg transition-colors disabled:opacity-40"
                          aria-label="Increase quantity"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 mt-2 text-[10px] font-semibold">
                      <button
                        type="button"
                        onClick={() =>
                          saveForLater(item.productId, item.selectedColor, item.selectedSize)
                        }
                        className="text-slate-500 hover:text-indigo-600 inline-flex items-center gap-1"
                      >
                        <Bookmark className="w-3 h-3" />
                        Save for later
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          removeItem(item.productId, item.selectedColor, item.selectedSize)
                        }
                        className="text-rose-500 hover:text-rose-700 inline-flex items-center gap-1"
                      >
                        <Trash2 className="w-3 h-3" />
                        Remove
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}

          {/* Saved For Later Quick Peek */}
          {savedForLater.length > 0 && (
            <div className="pt-4 mt-2 border-t border-slate-100 space-y-2">
              <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                <Bookmark className="w-3.5 h-3.5 text-indigo-500" />
                Saved for Later ({savedForLater.length})
              </p>
              {savedForLater.slice(0, 3).map((item) => (
                <div
                  key={`drawer-saved-${item.productId}-${item.selectedColor || ""}`}
                  className="flex items-center justify-between gap-2 p-2 rounded-xl bg-slate-50 border border-slate-100"
                >
                  <span className="text-[11px] font-semibold text-slate-700 truncate flex-1">
                    {item.product.name}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      moveToCart(item.productId, item.selectedColor, item.selectedSize)
                    }
                    className="text-[10px] font-bold text-indigo-600 hover:underline shrink-0"
                  >
                    Move to Bag
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Sticky Footer Summary */}
        {items.length > 0 && (
          <div className="border-t border-slate-200 bg-slate-50/90 p-5 space-y-3">
            {/* Quick Promo Chips */}
            {appliedCoupon ? (
              <div className="flex items-center justify-between bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2 text-[11px]">
                <span className="font-bold text-emerald-800 flex items-center gap-1.5">
                  <Tag className="w-3.5 h-3.5" />
                  {appliedCoupon.code}: Saved ₹{appliedCoupon.discountAmount.toLocaleString("en-IN")}
                </span>
                <button
                  type="button"
                  onClick={removeCoupon}
                  className="text-rose-600 font-bold hover:underline"
                >
                  Remove
                </button>
              </div>
            ) : (
              <div className="space-y-1">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-[10px] font-bold text-slate-500 flex items-center gap-1">
                    <Sparkles className="w-3 h-3 text-indigo-500" />
                    Coupons:
                  </span>
                  {["WELCOME10", "SHOP20", "SAVE500"].map((code) => (
                    <button
                      key={code}
                      type="button"
                      disabled={applyingCode === code}
                      onClick={() => handleQuickCoupon(code)}
                      className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-md bg-white border border-indigo-200 text-indigo-700 hover:bg-indigo-50 transition-colors disabled:opacity-50"
                    >
                      {applyingCode === code ? "..." : code}
                    </button>
                  ))}
                </div>
                {couponError && (
                  <p className="text-[10px] text-rose-600 font-semibold">{couponError}</p>
                )}
              </div>
            )}

            {/* Totals */}
            <div className="space-y-1 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span className="font-semibold">₹{subtotal.toLocaleString("en-IN")}</span>
              </div>
              {discount + couponDiscount > 0 && (
                <div className="flex justify-between text-emerald-700 font-semibold">
                  <span>Total Savings</span>
                  <span>- ₹{(discount + couponDiscount).toLocaleString("en-IN")}</span>
                </div>
              )}
              <div className="flex justify-between text-slate-600">
                <span>Delivery</span>
                <span className={deliveryFee === 0 ? "text-emerald-700 font-bold" : "font-semibold"}>
                  {deliveryFee === 0 ? "FREE" : `₹${deliveryFee}`}
                </span>
              </div>
              <div className="flex justify-between items-baseline pt-2 border-t border-slate-200">
                <span className="text-sm font-bold text-slate-900">Estimated Total</span>
                <span className="text-xl font-black text-slate-900">
                  ₹{grandTotal.toLocaleString("en-IN")}
                </span>
              </div>
            </div>

            {/* Dual Action CTAs */}
            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={handleViewCart}
                className="py-3 rounded-xl border-2 border-slate-300 hover:border-indigo-400 bg-white text-slate-800 font-bold text-xs transition-colors"
              >
                View Full Cart
              </button>
              <button
                type="button"
                onClick={handleCheckout}
                className="py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white font-extrabold text-xs shadow-lg shadow-indigo-500/20 flex items-center justify-center gap-1.5 transition-all active:scale-98"
              >
                <span>Checkout</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <p className="text-[10px] text-slate-400 text-center flex items-center justify-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              Multi-gateway encrypted checkout (UPI, Cards, EMI, Net Banking, COD)
            </p>
          </div>
        )}
      </aside>
    </div>
  );
};
