import { Product } from "../models/Product.js";
import { Review } from "../models/Review.js";

const REVIEWER_NAMES = [
  "Aarav Mehta", "Priya Nair", "Rohan Kulkarni", "Ananya Iyer", "Vikram Singh",
  "Sneha Reddy", "Kabir Sharma", "Divya Menon", "Arjun Verma", "Neha Joshi",
  "Siddharth Rao", "Meera Pillai", "Karan Malhotra", "Ishita Banerjee", "Aditya Patel",
  "Pooja Deshmukh", "Nikhil Gupta", "Kavya Krishnan", "Harsh Agarwal", "Ritu Chauhan",
  "Manish Tiwari", "Swati Kapoor", "Deepak Yadav", "Tanvi Bhat", "Gaurav Mishra",
  "Shreya Das", "Vivek Shetty", "Aditi Saxena", "Rahul Sen", "Nandini Bose",
];

const CITIES = [
  "Mumbai", "Bengaluru", "Delhi", "Hyderabad", "Pune",
  "Chennai", "Kolkata", "Ahmedabad", "Jaipur", "Kochi",
  "Chandigarh", "Indore", "Lucknow", "Surat", "Coimbatore",
];

interface CategoryReviewTemplates {
  positiveTitles: string[];
  goodTitles: string[];
  mixedTitles: string[];
  positiveBodies: ((brand: string, shortName: string) => string)[];
  goodBodies: ((brand: string, shortName: string) => string)[];
  mixedBodies: ((brand: string, shortName: string) => string)[];
  prosPool: string[];
}

function getTemplates(category: string): CategoryReviewTemplates {
  const cat = (category || "").toLowerCase();

  if (cat.includes("mobile")) {
    return {
      positiveTitles: [
        "Flagship feel and blazing fast daily performance",
        "Camera quality blew me away in low light",
        "Battery easily lasts past a full heavy workday",
        "Super crisp display and silky smooth scrolling",
      ],
      goodTitles: [
        "Solid upgrade for the price, reliable 5G",
        "Great build and clean software experience",
      ],
      mixedTitles: [
        "Good phone overall, fast charging could include cover",
      ],
      positiveBodies: [
        (b, n) => `Switched to the ${n} last week and honestly love how responsive it feels. ${b} nailed the display calibration and haptics. Indoor and night photos come out sharp with natural skin tones.`,
        (b, n) => `Using ${n} for work calls, navigation, and gaming. Zero heating issues so far and the battery comfortably finishes the day around 28%. Delivery arrived well packed and sealed.`,
        (b, n) => `Worth every rupee. The screen is effortless to read outdoors even in harsh sunlight, speakers are punchy, and 5G speeds have been rock solid across my commute.`,
        (b, n) => `Checked the Live Demo before buying and the real device matches expectations. ${b} build quality feels sturdy in hand and the camera autofocus locks almost instantly.`,
      ],
      goodBodies: [
        (b, n) => `Very happy with the ${n}. Performance is snappy for everyday apps and video streaming. Took a day to tweak camera settings to my liking, now results are consistently great.`,
        (b, n) => `Nice balanced smartphone from ${b}. Fingerprint unlock is fast, call clarity is crisp, and the finish resists smudges well.`,
      ],
      mixedBodies: [
        (b, n) => `Overall the ${n} performs smoothly and the screen is lovely. Wish the retail box had a basic transparent case included, otherwise a dependable choice.`,
      ],
      prosPool: ["Crisp display", "Great camera", "All-day battery", "Fast 5G", "Smooth UI", "Premium feel"],
    };
  }

  if (cat.includes("laptop")) {
    return {
      positiveTitles: [
        "Boots in seconds and handles heavy multitasking",
        "Whisper-quiet cooling even under big workloads",
        "Keyboard feels awesome for long coding sessions",
        "Bright accurate screen — great for design & media",
      ],
      goodTitles: [
        "Reliable workhorse for college and office work",
        "Slim, light, and holds charge impressively well",
      ],
      mixedTitles: [
        "Very capable laptop, wish there was one extra USB-A port",
      ],
      positiveBodies: [
        (b, n) => `Bought the ${n} for development and spreadsheets. Compiles fast, fan noise stays barely audible, and the trackpad accuracy is spot on. ${b} really delivered on build finish.`,
        (b, n) => `Loving the portability! Easily fits into my daily backpack and gets me through meetings all afternoon without hunting for a charger. The screen hinges feel rock solid.`,
        (b, n) => `No bloatware slowdowns, crisp webcam quality on video calls, and super fast SSD load times. Checked the specs in the live preview before ordering and it matches 100%.`,
        (b, n) => `Upgraded from a 4-year-old laptop and the jump in speed is night and day. ${b} thermal management keeps the palm rest cool even during long editing sessions.`,
      ],
      goodBodies: [
        (b, n) => `Great value machine from ${b}. Handles browser tabs, docs, and light editing effortlessly. Speakers are decent and battery gives about 7–8 hours on mixed use.`,
        (b, n) => `Clean minimalist look and dependable speed. Setup took under 10 minutes and everything worked straight out of the box.`,
      ],
      mixedBodies: [
        (b, n) => `Performance and screen on the ${n} are great for the price. I keep a compact USB hub in my bag for older peripherals, and with that it works flawlessly.`,
      ],
      prosPool: ["Fast boot", "Great keyboard", "Cool thermals", "Sharp display", "Lightweight", "Long battery"],
    };
  }

  if (cat.includes("electron")) {
    return {
      positiveTitles: [
        "Crystal clear output and effortless wireless pairing",
        "Exceeded expectations for the price point",
        "Solid build quality and super reliable daily use",
        "Rich detail, balanced depth, zero lag",
      ],
      goodTitles: [
        "Very good everyday performance and easy setup",
        "Clean design that blends neatly on my desk",
      ],
      mixedTitles: [
        "Performs well, manual instructions could be slightly larger",
      ],
      positiveBodies: [
        (b, n) => `Received the ${n} two days ahead of schedule. Pairing took barely five seconds and the clarity genuinely surprised me — ${b} clearly tuned this well for everyday listening and entertainment.`,
        (b, n) => `Used this daily for over a week now. Battery holds up great, buttons give nice tactile feedback, and the finish looks way more premium in person.`,
        (b, n) => `Exactly what I needed for work calls and weekend movies. Stable connection with no dropouts across rooms and comfortable enough for extended sessions.`,
        (b, n) => `Great packaging, authentic ${b} warranty card included, and instant plug-and-play setup. Happy with the purchase and would recommend to friends.`,
      ],
      goodBodies: [
        (b, n) => `Good value from ${b}. Setup was quick and output quality is clean without distortion even at higher volumes.`,
        (b, n) => `Dependable product for daily use. Controls are intuitive and build feels sturdy enough to last.`,
      ],
      mixedBodies: [
        (b, n) => `Overall solid quality from the ${n}. Takes a few minutes to learn the button shortcuts, after which it works seamlessly.`,
      ],
      prosPool: ["Clear sound", "Easy pairing", "Great battery", "Solid build", "Value for money", "Fast delivery"],
    };
  }

  if (cat.includes("shoe")) {
    return {
      positiveTitles: [
        "Cloud-like cushioning right out of the box",
        "True to size and zero break-in pain",
        "Lightweight with awesome grip on wet pavement",
        "Looks super sharp and feels breathable all day",
      ],
      goodTitles: [
        "Comfortable daily pair with clean stitching",
        "Good arch support for long walks and gym",
      ],
      mixedTitles: [
        "Great comfort; wide-foot buyers may size up half a size",
      ],
      positiveBodies: [
        (b, n) => `Wore the ${n} for an 8 km morning run and my knees felt noticeably fresher afterward. ${b} nailed the midsole bounce and breathable upper.`,
        (b, n) => `Ordered my usual UK size and the fit is spot on. Super comfortable for standing/commuting all day and pairs well with both joggers and jeans.`,
        (b, n) => `Finish, glue lines, and insole padding are all top notch. Zero squeaking, solid traction, and authentic ${b} packaging.`,
        (b, n) => `Really impressed with how light these feel! Air moves through nicely even in warm weather and the heel lock prevents slipping.`,
      ],
      goodBodies: [
        (b, n) => `Very comfortable everyday pair from ${b}. Looks even cleaner in daylight than in studio shots. Nice steady grip.`,
        (b, n) => `Solid value footwear. Cushioning softens nicely after the first couple of walks.`,
      ],
      mixedBodies: [
        (b, n) => `Good styling and cushioning on the ${n}. If you prefer extra toe room or wear thick socks, going one size up is a smart move.`,
      ],
      prosPool: ["True to size", "Soft cushion", "Breathable", "Strong grip", "Lightweight", "Great style"],
    };
  }

  if (cat.includes("fashion")) {
    return {
      positiveTitles: [
        "Soft breathable fabric and super flattering fit",
        "Color stays vibrant even after multiple washes",
        "Tailored look without feeling stiff",
        "Great stitching quality — looks boutique-made",
      ],
      goodTitles: [
        "Nice everyday piece, true to size chart",
        "Comfortable wear for office and weekend outings",
      ],
      mixedTitles: [
        "Good quality material, slight ironing needed after wash",
      ],
      positiveBodies: [
        (b, n) => `The fabric on this ${n} feels noticeably softer than typical online finds. ${b} cut it really nicely around the shoulders and it drapes cleanly without clinging.`,
        (b, n) => `Washed it twice already — zero shrinkage, zero color bleed, and seams stayed crisp. True to size and very breathable for humid days.`,
        (b, n) => `Got compliments the very first time I wore it! Looks refined dressed up or casual with sneakers.`,
        (b, n) => `Followed the size chart and it fits like a charm. Clean finishing on collars and hems, fast neatly folded delivery.`,
      ],
      goodBodies: [
        (b, n) => `Good comfortable fit from ${b}. Nice color tone matching the product photo closely.`,
        (b, n) => `Pleasant daily wear fabric and decent weight — not see-through and holds shape well.`,
      ],
      mixedBodies: [
        (b, n) => `Nice style and accurate sizing. Just give it a quick steam after laundry for that crisp fresh look.`,
      ],
      prosPool: ["Soft fabric", "True to size", "Neat stitching", "No color fade", "Breathable", "Stylish fit"],
    };
  }

  if (cat.includes("home") || cat.includes("kitchen")) {
    return {
      positiveTitles: [
        "Saved me so much time in the kitchen every day",
        "Quiet, sturdy, and super easy to clean",
        "Heats evenly and feels built to last years",
        "Compact footprint yet plenty of family capacity",
      ],
      goodTitles: [
        "Handy practical upgrade for daily cooking",
        "Simple controls and reliable output",
      ],
      mixedTitles: [
        "Works efficiently, cord could be a bit longer",
      ],
      positiveBodies: [
        (b, n) => `Using the ${n} almost every morning now. ${b} clearly designed this with practical home use in mind — cleans up in two minutes and sits neatly on the counter.`,
        (b, n) => `Build quality feels heavy-duty and reassuring. Even performance every cycle and zero plastic odor out of the box.`,
        (b, n) => `Followed the live action guide to set it up and had it running in minutes. Great addition to our household routine.`,
        (b, n) => `Very happy with this purchase! Much quieter than our older unit and noticeably more energy efficient.`,
      ],
      goodBodies: [
        (b, n) => `Reliable appliance from ${b}. Does exactly what it promises with straightforward controls.`,
        (b, n) => `Sturdy materials, easy maintenance, and delivered safely with protective cushioning.`,
      ],
      mixedBodies: [
        (b, n) => `Very good daily performance on the ${n}. Keep it close to a wall socket since the power cord is standard length.`,
      ],
      prosPool: ["Easy to clean", "Sturdy build", "Time saver", "Even performance", "Compact size", "Great value"],
    };
  }

  if (cat.includes("beauty")) {
    return {
      positiveTitles: [
        "Lightweight texture, absorbs quickly with zero stickiness",
        "Noticeably smoother feel within just two weeks",
        "Gentle formula that works great on sensitive skin",
        "Authentic sealed pack and subtle pleasant finish",
      ],
      goodTitles: [
        "Nice everyday addition to my morning routine",
        "Good consistency and neat mess-free packaging",
      ],
      mixedTitles: [
        "Good formula, a little goes a long way so dose gently",
      ],
      positiveBodies: [
        (b, n) => `Started adding the ${n} to my daily routine and love how light it feels. ${b} got the texture right — blends cleanly under sunscreen and makeup without pilling.`,
        (b, n) => `No irritation or heavy fragrance at all. Skin feels refreshed and balanced right through humid afternoons.`,
        (b, n) => `Arrived factory sealed with a long expiry date. Neat applicator makes measuring effortless.`,
        (b, n) => `Already planning to repurchase once this bottle finishes. Gentle, consistent, and worth the price.`,
      ],
      goodBodies: [
        (b, n) => `Pleasant daily formula from ${b}. Absorbs fast and leaves a natural non-greasy finish.`,
        (b, n) => `Solid value for the size — bottle easily lasts several weeks with regular use.`,
      ],
      mixedBodies: [
        (b, n) => `Works well overall on the ${n}. Start with a tiny amount first since the texture is nicely concentrated.`,
      ],
      prosPool: ["Lightweight", "Gentle formula", "Quick absorb", "Long expiry", "Authentic pack", "Great finish"],
    };
  }

  return {
    positiveTitles: [
      "Awesome quality — exceeded my expectations",
      "Really well crafted and super fun/useful daily",
      "Authentic packaging and delivered right on time",
      "Would happily buy again or gift to family",
    ],
    goodTitles: [
      "Solid everyday quality for the price",
      "Exactly as described in the specs & live demo",
    ],
    mixedTitles: [
      "Good overall product, packaging box had a tiny dent",
    ],
    positiveBodies: [
      (b, n) => `Really pleased with the ${n}. ${b} quality is evident right out of the box — durable finish, accurate sizing, and performs exactly as showcased.`,
      (b, n) => `Checked the live demo preview before ordering and the actual item feels even better in person. Great balance of quality and price.`,
      (b, n) => `Arrived safely within 2 days. Everything needed was included and it has quickly become a daily favorite at home.`,
      (b, n) => `Zero regrets picking this over pricier alternatives. Reliable, thoughtful design, and authentic verified seal.`,
    ],
    goodBodies: [
      (b, n) => `Good value purchase from ${b}. Sturdy feel and works smoothly as expected.`,
      (b, n) => `Neat finishing and dependable performance — matches the product listing accurately.`,
    ],
    mixedBodies: [
      (b, n) => `The ${n} itself works great and feels solid. Outer shipping carton had a small crease, though the item inside was completely safe.`,
    ],
    prosPool: ["Great quality", "Value for money", "Fast delivery", "Authentic item", "Durable build", "Recommended"],
  };
}

function hashString(str: string): number {
  let hash = 2166136261;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return Math.abs(hash);
}

/**
 * Generates consistent, authentic, product-aware customer reviews for any catalog product.
 * Guarantees every product has meaningful verified reviews with realistic ratings, pros, and helpful counts.
 */
export function getSeededReviewsForProduct(product: Product): Review[] {
  const seed = hashString(product.id || product.slug || product.name);
  const templates = getTemplates(product.category);
  const shortName = product.name.split(" ").slice(0, 5).join(" ");
  const reviewCount = 5 + (seed % 2); // 5 or 6 rich reviews per product

  const ratingsPool =
    product.rating >= 4.5
      ? [5, 5, 5, 4, 5, 4]
      : product.rating >= 4.0
      ? [5, 4, 5, 4, 3, 5]
      : [4, 5, 3, 4, 4, 3];

  const reviews: Review[] = [];
  const baseDate = new Date("2026-11-28T10:00:00Z").getTime();

  for (let i = 0; i < reviewCount; i++) {
    const rSeed = hashString(`${product.id}-rev-${i}`);
    const rating = ratingsPool[i % ratingsPool.length];
    const reviewerName = REVIEWER_NAMES[(rSeed + i * 7) % REVIEWER_NAMES.length];
    const city = CITIES[(rSeed + i * 3) % CITIES.length];
    const daysAgo = 3 + i * 11 + (rSeed % 9);
    const createdAt = new Date(baseDate - daysAgo * 86400000).toISOString();

    let title = "";
    let comment = "";
    if (rating === 5) {
      title = templates.positiveTitles[(rSeed + i) % templates.positiveTitles.length];
      comment = templates.positiveBodies[(rSeed + i) % templates.positiveBodies.length](
        product.brand,
        shortName
      );
    } else if (rating === 4) {
      title = templates.goodTitles[(rSeed + i) % templates.goodTitles.length];
      comment = templates.goodBodies[(rSeed + i) % templates.goodBodies.length](
        product.brand,
        shortName
      );
    } else {
      title = templates.mixedTitles[(rSeed + i) % templates.mixedTitles.length];
      comment = templates.mixedBodies[(rSeed + i) % templates.mixedBodies.length](
        product.brand,
        shortName
      );
    }

    const prosStart = (rSeed + i) % templates.prosPool.length;
    const pros = [
      templates.prosPool[prosStart],
      templates.prosPool[(prosStart + 2) % templates.prosPool.length],
    ];

    const parts: string[] = [];
    if (product.colors && product.colors.length > 0) {
      parts.push(`Color: ${product.colors[(rSeed + i) % product.colors.length]}`);
    }
    if (product.sizes && product.sizes.length > 0) {
      parts.push(`Size: ${product.sizes[(rSeed + i) % product.sizes.length]}`);
    }

    reviews.push({
      id: `seed-${product.id}-${i + 1}`,
      productId: product.id,
      userId: `usr-verified-${(rSeed % 900) + 100}`,
      userName: reviewerName,
      rating,
      title,
      comment,
      isVerifiedPurchase: i < reviewCount - 1 || rSeed % 3 !== 0,
      helpfulVotes: 4 + ((rSeed % 37) + (rating === 5 ? 8 : 0)),
      createdAt,
      pros,
      city,
      variantLabel: parts.length > 0 ? parts.join(" • ") : undefined,
    });
  }

  return reviews;
}
