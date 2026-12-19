import React, { useState, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import {
  Star,
  CheckCircle,
  ThumbsUp,
  MessageSquare,
  X,
  Filter,
  SlidersHorizontal,
  Sparkles,
  MapPin,
} from "lucide-react";
import { Review, Product } from "../../types";
import { reviewApi } from "../../services/api";
import { RatingStars } from "../common/RatingStars";
import { useAuthStore } from "../../store/authStore";
import { useLocationStore } from "../../store/locationStore";

interface ReviewSectionProps {
  product: Product;
}

const EXPERIENCE_TAGS = [
  "Great value",
  "Premium build",
  "Fast delivery",
  "True to photos",
  "Easy to use",
  "Recommended",
];

const AVATAR_COLORS = [
  "bg-indigo-100 text-indigo-700",
  "bg-emerald-100 text-emerald-700",
  "bg-violet-100 text-violet-700",
  "bg-amber-100 text-amber-800",
  "bg-cyan-100 text-cyan-800",
  "bg-rose-100 text-rose-700",
];

const HELPFUL_STORAGE_KEY = "shopsphere_helpful_votes";

function getStoredHelpfulVotes(): string[] {
  try {
    const raw = localStorage.getItem(HELPFUL_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export const ReviewSection: React.FC<ReviewSectionProps> = ({ product }) => {
  const user = useAuthStore((s) => s.user);
  const city = useLocationStore((s) => s.city);

  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [sortBy, setSortBy] = useState<"helpful" | "recent" | "highest" | "lowest">("helpful");
  const [starFilter, setStarFilter] = useState<number | null>(null);
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [votedIds, setVotedIds] = useState<string[]>(() => getStoredHelpfulVotes());

  // Modal states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [title, setTitle] = useState("");
  const [comment, setComment] = useState("");
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    fetchReviews();
    setStarFilter(null);
    setVerifiedOnly(false);
  }, [product.id]);

  const fetchReviews = async () => {
    setLoading(true);
    try {
      const res = await reviewApi.getProductReviews(product.id);
      setReviews(res.reviews || []);
    } catch (err) {
      console.error("Failed to load reviews", err);
    } finally {
      setLoading(false);
    }
  };

  // Accurate distribution based on actual fetched reviews
  const distribution = useMemo(() => {
    const dist: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    reviews.forEach((r) => {
      const rounded = Math.max(1, Math.min(5, Math.round(r.rating)));
      dist[rounded] = (dist[rounded] || 0) + 1;
    });
    return dist;
  }, [reviews]);

  const avgRating = useMemo(() => {
    if (reviews.length === 0) return product.rating;
    const sum = reviews.reduce((acc, r) => acc + r.rating, 0);
    return Number((sum / reviews.length).toFixed(1));
  }, [reviews, product.rating]);

  // Filtered & sorted review list
  const visibleReviews = useMemo(() => {
    let list = [...reviews];
    if (starFilter !== null) {
      list = list.filter((r) => Math.round(r.rating) === starFilter);
    }
    if (verifiedOnly) {
      list = list.filter((r) => r.isVerifiedPurchase);
    }
    switch (sortBy) {
      case "recent":
        list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        break;
      case "highest":
        list.sort((a, b) => b.rating - a.rating || b.helpfulVotes - a.helpfulVotes);
        break;
      case "lowest":
        list.sort((a, b) => a.rating - b.rating || b.helpfulVotes - a.helpfulVotes);
        break;
      case "helpful":
      default:
        list.sort((a, b) => b.helpfulVotes - a.helpfulVotes);
        break;
    }
    return list;
  }, [reviews, starFilter, verifiedOnly, sortBy]);

  // Collect top customer sentiment tags across reviews
  const topPros = useMemo(() => {
    const counts: Record<string, number> = {};
    reviews.forEach((r) => {
      (r.pros || []).forEach((tag) => {
        counts[tag] = (counts[tag] || 0) + 1;
      });
    });
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6);
  }, [reviews]);

  const handleHelpfulVote = async (reviewId: string) => {
    if (votedIds.includes(reviewId)) return;
    const updatedVotes = [...votedIds, reviewId];
    setVotedIds(updatedVotes);
    try {
      localStorage.setItem(HELPFUL_STORAGE_KEY, JSON.stringify(updatedVotes));
    } catch {
      // ignore storage errors
    }

    setReviews((prev) =>
      prev.map((r) => (r.id === reviewId ? { ...r, helpfulVotes: (r.helpfulVotes || 0) + 1 } : r))
    );

    try {
      await reviewApi.markHelpful(reviewId);
    } catch {
      // keep optimistic UI update
    }
  };

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag)
        ? prev.filter((t) => t !== tag)
        : prev.length < 4
        ? [...prev, tag]
        : prev
    );
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      setErrorMsg("Please sign in to publish your review.");
      return;
    }
    if (!comment.trim()) {
      setErrorMsg("Please write a few words about your experience.");
      return;
    }

    setSubmitting(true);
    setErrorMsg("");
    try {
      const res = await reviewApi.submitReview({
        productId: product.id,
        rating,
        title: title.trim() || "Verified Customer Experience",
        comment: comment.trim(),
        pros: selectedTags.length > 0 ? selectedTags : undefined,
        city: city || "India",
      });
      setReviews((prev) => [res.review, ...prev]);
      setSuccessMsg("Thank you! Your review has been published.");
      setTitle("");
      setComment("");
      setSelectedTags([]);
      setStarFilter(null);
      setSortBy("recent");
      setTimeout(() => {
        setIsModalOpen(false);
        setSuccessMsg("");
      }, 1200);
    } catch (err: any) {
      setErrorMsg(err.response?.data?.error || "Failed to submit review");
    } finally {
      setSubmitting(false);
    }
  };

  const totalCount = Math.max(reviews.length, 1);

  return (
    <div className="bg-white rounded-3xl border border-slate-200/80 p-5 sm:p-8 shadow-subtle my-8">
      <div className="flex flex-col lg:flex-row gap-8 lg:gap-10">
        {/* Left Column: Summary & Interactive Rating Breakdown */}
        <div className="lg:w-80 shrink-0 space-y-5">
          <div>
            <h3 className="text-xl font-extrabold text-slate-900">Customer Reviews</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Real feedback from verified buyers across India
            </p>
          </div>

          <div className="flex items-center gap-3.5 p-4 rounded-2xl bg-slate-50 border border-slate-200/80">
            <span className="text-4xl font-black text-slate-900 leading-none">
              {avgRating.toFixed(1)}
            </span>
            <div className="space-y-1">
              <RatingStars rating={avgRating} size="md" showCount={false} />
              <span className="text-xs text-slate-500 block font-medium">
                {reviews.length} written {reviews.length === 1 ? "review" : "reviews"} •{" "}
                {Math.max(product.reviewsCount, reviews.length).toLocaleString("en-IN")} ratings
              </span>
            </div>
          </div>

          {/* Clickable 5 to 1 star distribution bars */}
          <div className="space-y-1.5">
            {[5, 4, 3, 2, 1].map((stars) => {
              const count = distribution[stars] || 0;
              const pct = reviews.length > 0 ? Math.round((count / totalCount) * 100) : 0;
              const isSelected = starFilter === stars;

              return (
                <button
                  key={stars}
                  type="button"
                  onClick={() => setStarFilter(isSelected ? null : stars)}
                  className={`w-full flex items-center gap-2 text-xs px-2 py-1.5 rounded-lg transition-all ${
                    isSelected
                      ? "bg-indigo-50 ring-1 ring-indigo-300"
                      : "hover:bg-slate-50"
                  }`}
                >
                  <span className="w-12 font-semibold text-indigo-700 text-left shrink-0">
                    {stars} star
                  </span>
                  <div className="flex-1 h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        isSelected ? "bg-indigo-600" : "bg-amber-400"
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="w-9 text-right text-slate-500 font-semibold shrink-0">
                    {pct}%
                  </span>
                </button>
              );
            })}
            {starFilter !== null && (
              <button
                type="button"
                onClick={() => setStarFilter(null)}
                className="text-[11px] font-bold text-indigo-600 hover:underline pl-2 pt-1"
              >
                Clear star filter ({starFilter}★)
              </button>
            )}
          </div>

          {/* What buyers highlight */}
          {topPros.length > 0 && (
            <div className="pt-2 border-t border-slate-100">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 mb-2">
                <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                <span>Buyers Highlight</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {topPros.map(([tag, count]) => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200/80 text-emerald-800 text-[11px] font-semibold"
                  >
                    <span>{tag}</span>
                    <span className="text-emerald-600 font-bold">({count})</span>
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Write a review action card */}
          <div className="p-4 bg-gradient-to-br from-indigo-50/80 to-slate-50 border border-indigo-100 rounded-2xl">
            <h4 className="font-bold text-slate-900 text-sm mb-1">Review this product</h4>
            <p className="text-xs text-slate-600 mb-3">
              Share how the product works for you and help other shoppers decide.
            </p>
            <button
              type="button"
              onClick={() => {
                setErrorMsg("");
                setIsModalOpen(true);
              }}
              className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl transition-all shadow-sm active:scale-98"
            >
              Write a Customer Review
            </button>
          </div>
        </div>

        {/* Right Column: Customer Reviews List */}
        <div className="flex-1 min-w-0">
          {/* Filters & Sorting Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5 pb-3 border-b border-slate-100">
            <div className="flex flex-wrap items-center gap-2">
              <h4 className="font-bold text-slate-900 text-base mr-1">
                Feedback ({visibleReviews.length})
              </h4>

              <button
                type="button"
                onClick={() => setVerifiedOnly((v) => !v)}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border transition-all ${
                  verifiedOnly
                    ? "bg-emerald-600 text-white border-emerald-600"
                    : "bg-white text-slate-600 border-slate-200 hover:border-slate-300"
                }`}
              >
                <CheckCircle className="w-3 h-3" />
                Verified Only
              </button>

              {starFilter !== null && (
                <button
                  type="button"
                  onClick={() => setStarFilter(null)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200"
                >
                  <Filter className="w-3 h-3" />
                  {starFilter}★ Only
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <SlidersHorizontal className="w-3.5 h-3.5 text-slate-400" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="text-xs font-semibold text-slate-700 bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                aria-label="Sort reviews"
              >
                <option value="helpful">Most Helpful</option>
                <option value="recent">Most Recent</option>
                <option value="highest">Highest Rated</option>
                <option value="lowest">Lowest Rated</option>
              </select>
            </div>
          </div>

          {loading ? (
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="p-4 rounded-2xl border border-slate-100 bg-slate-50/70 animate-pulse space-y-2.5">
                  <div className="h-4 w-36 bg-slate-200 rounded" />
                  <div className="h-3 w-56 bg-slate-200 rounded" />
                  <div className="h-12 w-full bg-slate-200 rounded" />
                </div>
              ))}
            </div>
          ) : visibleReviews.length === 0 ? (
            <div className="p-8 text-center bg-slate-50 rounded-2xl border border-slate-100 text-slate-500">
              <MessageSquare className="w-8 h-8 text-slate-300 mx-auto mb-2" />
              <p className="font-semibold text-sm text-slate-700">No reviews match this filter.</p>
              <button
                type="button"
                onClick={() => {
                  setStarFilter(null);
                  setVerifiedOnly(false);
                }}
                className="text-xs font-bold text-indigo-600 hover:underline mt-2"
              >
                Show all reviews
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {visibleReviews.map((rev, idx) => {
                const avatarStyle = AVATAR_COLORS[idx % AVATAR_COLORS.length];
                const hasVoted = votedIds.includes(rev.id);

                return (
                  <article
                    key={rev.id}
                    className="p-4 sm:p-5 rounded-2xl border border-slate-200/70 bg-slate-50/40 hover:bg-white hover:border-slate-300/80 transition-all space-y-2.5"
                  >
                    {/* Author row */}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <div
                          className={`w-8 h-8 rounded-full font-bold text-xs flex items-center justify-center ${avatarStyle}`}
                        >
                          {rev.userName.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-slate-900 text-sm">
                              {rev.userName}
                            </span>
                            {rev.isVerifiedPurchase && (
                              <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded-full">
                                <CheckCircle className="w-2.5 h-2.5" />
                                Verified Purchase
                              </span>
                            )}
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
                            {rev.city && (
                              <span className="inline-flex items-center gap-0.5">
                                <MapPin className="w-2.5 h-2.5" />
                                {rev.city}
                              </span>
                            )}
                            {rev.city && <span>•</span>}
                            <span>
                              Reviewed on{" "}
                              {new Date(rev.createdAt).toLocaleDateString("en-IN", {
                                month: "short",
                                day: "numeric",
                                year: "numeric",
                              })}
                            </span>
                          </div>
                        </div>
                      </div>

                      {rev.variantLabel && (
                        <span className="text-[10px] font-semibold text-slate-600 bg-white border border-slate-200 px-2 py-0.5 rounded-lg">
                          {rev.variantLabel}
                        </span>
                      )}
                    </div>

                    {/* Stars & headline */}
                    <div className="flex flex-wrap items-center gap-2">
                      <RatingStars rating={rev.rating} size="sm" showCount={false} />
                      <h5 className="font-bold text-slate-900 text-sm">{rev.title}</h5>
                    </div>

                    {/* Comment body */}
                    <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                      {rev.comment}
                    </p>

                    {/* Pros chips */}
                    {rev.pros && rev.pros.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-0.5">
                        {rev.pros.map((pro) => (
                          <span
                            key={pro}
                            className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-100"
                          >
                            + {pro}
                          </span>
                        ))}
                      </div>
                    )}

                    {/* Helpful action */}
                    <div className="pt-2 flex items-center justify-between border-t border-slate-100/80">
                      <button
                        type="button"
                        onClick={() => handleHelpfulVote(rev.id)}
                        disabled={hasVoted}
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-[11px] font-semibold border transition-all ${
                          hasVoted
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200 cursor-default"
                            : "bg-white text-slate-600 border-slate-200 hover:border-indigo-300 hover:text-indigo-700"
                        }`}
                      >
                        <ThumbsUp className={`w-3.5 h-3.5 ${hasVoted ? "fill-emerald-600 text-emerald-600" : ""}`} />
                        <span>{hasVoted ? "Marked Helpful" : "Helpful"}</span>
                        <span className="text-slate-400">({rev.helpfulVotes})</span>
                      </button>

                      <span className="text-[10px] text-slate-400">
                        {rev.helpfulVotes > 0
                          ? `${rev.helpfulVotes} ${rev.helpfulVotes === 1 ? "person" : "people"} found this helpful`
                          : "Be the first to find this helpful"}
                      </span>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Review Submission Modal */}
      {isModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in"
          onClick={() => setIsModalOpen(false)}
        >
          <div
            className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl relative border border-slate-100"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-700 rounded-full hover:bg-slate-100 transition-colors"
              aria-label="Close review modal"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-lg font-extrabold text-slate-900 mb-0.5">Write a Review</h3>
            <p className="text-xs text-slate-500 mb-4 line-clamp-1">{product.name}</p>

            {!user ? (
              <div className="p-5 bg-indigo-50/70 border border-indigo-200 rounded-2xl text-center space-y-3">
                <p className="text-sm font-bold text-slate-900">Sign in to share your review</p>
                <p className="text-xs text-slate-600">
                  Your feedback helps millions of ShopSphere shoppers pick the right product.
                </p>
                <Link
                  to={`/login?redirect=${encodeURIComponent(window.location.pathname)}`}
                  className="inline-flex px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-sm"
                >
                  Sign In to Continue
                </Link>
              </div>
            ) : successMsg ? (
              <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-center text-sm font-semibold">
                {successMsg}
              </div>
            ) : (
              <form onSubmit={handleSubmitReview} className="space-y-4">
                {errorMsg && (
                  <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs font-semibold">
                    {errorMsg}
                  </div>
                )}

                {/* Star Rating Picker */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Overall Rating
                  </label>
                  <div className="flex items-center gap-1.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onMouseEnter={() => setHoverRating(star)}
                        onMouseLeave={() => setHoverRating(0)}
                        onClick={() => setRating(star)}
                        className="p-1 focus:outline-none transition-transform active:scale-125"
                      >
                        <Star
                          className={`w-7 h-7 transition-colors ${
                            (hoverRating || rating) >= star
                              ? "text-amber-500 fill-amber-500"
                              : "text-slate-200 fill-slate-200"
                          }`}
                        />
                      </button>
                    ))}
                    <span className="ml-2 text-xs font-bold text-slate-700">
                      {hoverRating || rating} out of 5 stars
                    </span>
                  </div>
                </div>

                {/* Experience Tags */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Quick Highlights (Optional, up to 4)
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {EXPERIENCE_TAGS.map((tag) => {
                      const active = selectedTags.includes(tag);
                      return (
                        <button
                          key={tag}
                          type="button"
                          onClick={() => toggleTag(tag)}
                          className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-all ${
                            active
                              ? "bg-indigo-600 text-white border-indigo-600"
                              : "bg-slate-50 text-slate-600 border-slate-200 hover:border-indigo-300"
                          }`}
                        >
                          {active ? "✓ " : "+ "}
                          {tag}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Review Headline */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Headline
                  </label>
                  <input
                    type="text"
                    placeholder="Sum up your experience in a sentence"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                {/* Written Review */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Written Review
                  </label>
                  <textarea
                    rows={4}
                    required
                    placeholder="How did the product perform? What stood out?"
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="px-4 py-2 border border-slate-300 text-slate-700 font-bold text-xs rounded-xl hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-sm disabled:opacity-50"
                  >
                    {submitting ? "Publishing..." : "Publish Review"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
