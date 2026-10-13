const Listing = require("../models/listing");

// Helper: Calculate real rating stats for listings
function computeRatingStats(listing) {
    if (!listing.reviews || listing.reviews.length === 0) {
        return { average: null, count: 0, display: "New" };
    }
    const sum = listing.reviews.reduce((acc, r) => acc + (Number(r.rating) || 0), 0);
    const avg = (sum / listing.reviews.length).toFixed(2);
    return { average: Number(avg), count: listing.reviews.length, display: avg };
}

// Starter curated editorial stories
const TRAVEL_STORIES = [
    {
        slug: "coastal-escapes-beachfront-villas",
        title: "Coastal Escapes: How to Choose the Perfect Beachfront Stay",
        category: "Travel Guide",
        readTime: "5 min read",
        date: "October 2026",
        image: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=800&q=80",
        summary: "From private coves to surf-ready shores, learn what features matter most when booking seaside villas.",
        content: `
            <p class="lead">There is nothing quite like waking up to the rhythmic sound of ocean waves and stepping directly onto warm sand. But booking a beachfront property requires attention to details that standard hotel stays rarely demand.</p>
            
            <h4 class="fw-bold mt-4 mb-2">1. Direct Beach Access vs. Ocean View</h4>
            <p>One of the most frequent misunderstandings among coastal travelers is the distinction between an ocean view and direct beachfront access. An ocean view can mean looking at the sea from a hillside two miles away, whereas beachfront means direct access to the sand. On Wanderlust, look closely at listing descriptions and photo captions to verify access pathways.</p>
            
            <h4 class="fw-bold mt-4 mb-2">2. Checking Tidal Shifts and Seasonal Weather</h4>
            <p>Tides can drastically change a coastline between morning and late afternoon. Certain tropical shores experience seasonal monsoons or strong rip currents during specific months. Check with your host about local swimming conditions before finalizing your dates.</p>
            
            <h4 class="fw-bold mt-4 mb-2">3. Essential Coastal Amenities</h4>
            <p>High humidity and salty sea breezes mean that efficient air conditioning, outdoor showers to rinse sand, and covered shaded verandas make an enormous difference in day-to-day comfort. Ensure your selected stay offers dedicated beach gear such as umbrellas and towels.</p>
        `
    },
    {
        slug: "mountain-cabins-high-altitude-guide",
        title: "Mountain Retreats: What to Prepare for High-Altitude Cabins",
        category: "Preparation",
        readTime: "6 min read",
        date: "September 2026",
        image: "https://images.unsplash.com/photo-1510312305653-8ed496efae75?auto=format&fit=crop&w=800&q=80",
        summary: "Essential advice for secluded alpine chalets, seasonal road conditions, and cozy off-grid stays.",
        content: `
            <p class="lead">Secluded mountain cabins offer unmatched tranquility, crisp pine air, and starlit nights far from city glow. Here is what every traveler should know before heading into the hills.</p>
            
            <h4 class="fw-bold mt-4 mb-2">1. Road Access and Vehicle Clearance</h4>
            <p>Alpine stays often feature gravel driveways, steep inclines, or unpaved forest access roads. During winter and monsoon months, AWD (All-Wheel Drive) or 4WD vehicles may be recommended or required. Always message your host prior to departure to check recent trail and road conditions.</p>
            
            <h4 class="fw-bold mt-4 mb-2">2. Heating and Power Reliability</h4>
            <p>Check whether your mountain stay relies on wood-burning fireplaces, central heating, or space heaters. In remote mountain zones, brief power fluctuations can occur during severe weather. Most seasoned Wanderlust mountain hosts provide backup firewood, warm blankets, and emergency lanterns.</p>
            
            <h4 class="fw-bold mt-4 mb-2">3. Stocking Up on Essentials</h4>
            <p>Grocery markets in mountain towns may have limited hours or be situated 20 to 30 minutes away. Plan your grocery provisions ahead of check-in so you can spend your evenings relaxing by the hearth rather than hunting for provisions.</p>
        `
    },
    {
        slug: "sustainable-tourism-supporting-local-communities",
        title: "Sustainable Travel: Respecting Culture & Supporting Local Economies",
        category: "Conscious Travel",
        readTime: "4 min read",
        date: "August 2026",
        image: "https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?auto=format&fit=crop&w=800&q=80",
        summary: "How thoughtful travel practices preserve destinations and foster meaningful connections with hosts.",
        content: `
            <p class="lead">Travel is at its most rewarding when it creates a positive impact on the communities that welcome us into their hometowns and neighborhoods.</p>
            
            <h4 class="fw-bold mt-4 mb-2">1. Dining and Shopping Small</h4>
            <p>Rather than relying solely on international chains, ask your Wanderlust host for their favorite family-run bakeries, farm stands, and neighborhood eateries. Your spending directly supports local livelihoods and provides an authentic taste of local culinary culture.</p>
            
            <h4 class="fw-bold mt-4 mb-2">2. Respecting Community Quiet Hours</h4>
            <p>Many Wanderlust homes are nestled in residential neighborhoods where families live and work. Keeping noise down after 10 PM and respecting waste sorting guidelines ensures a harmonious relationship between travelers and local residents.</p>
            
            <h4 class="fw-bold mt-4 mb-2">3. Conserving Resources in Sensitive Ecosystems</h4>
            <p>Whether visiting a water-scarce Greek island, a secluded desert oasis, or a pristine alpine valley, minding your water and electricity consumption leaves these fragile environments flourishing for future generations.</p>
        `
    }
];

// 1. Root Landing Page: GET /
module.exports.renderHome = async (req, res) => {
    // A. Fetch featured stays (highest price or recent, with populated reviews)
    const allListings = await Listing.find({}).populate("reviews").sort({ _id: -1 });

    const featuredListings = allListings.slice(0, 8).map(l => {
        l.ratingStats = computeRatingStats(l);
        return l;
    });

    // B. Fetch distinct destinations and aggregate counts
    const destinationsMap = {};
    allListings.forEach(l => {
        if (l.location && l.country) {
            const key = `${l.location}, ${l.country}`;
            if (!destinationsMap[key]) {
                destinationsMap[key] = {
                    name: l.location,
                    country: l.country,
                    count: 0,
                    image: (l.image && (l.image.url || l.image)) || "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=500&q=80"
                };
            }
            destinationsMap[key].count++;
        }
    });

    const popularDestinations = Object.values(destinationsMap)
        .sort((a, b) => b.count - a.count)
        .slice(0, 6);

    // C. Unique categories with counts
    const categoryCounts = {};
    allListings.forEach(l => {
        if (l.category) {
            categoryCounts[l.category] = (categoryCounts[l.category] || 0) + 1;
        }
    });

    // D. User wishlist IDs for instant heart badges
    let userWishlist = [];
    if (req.user && req.user.wishlist) {
        userWishlist = req.user.wishlist.map(id => id.toString());
    }

    res.render("pages/home.ejs", {
        featuredListings,
        popularDestinations,
        categoryCounts,
        totalListingsCount: allListings.length,
        userWishlist,
        stories: TRAVEL_STORIES.slice(0, 3)
    });
};

// 2. About Us: GET /about
module.exports.renderAbout = (req, res) => {
    res.render("pages/about.ejs");
};

// 3. Careers: GET /careers
module.exports.renderCareers = (req, res) => {
    res.render("pages/careers.ejs");
};

// 4. Press & Newsroom: GET /press
module.exports.renderPress = (req, res) => {
    res.render("pages/press.ejs");
};

// 5. Travel Stories: GET /stories
module.exports.renderStories = (req, res) => {
    res.render("pages/stories.ejs", { stories: TRAVEL_STORIES });
};

// 5b. Story Detail: GET /stories/:slug
module.exports.renderStoryDetail = (req, res) => {
    const { slug } = req.params;
    const story = TRAVEL_STORIES.find(s => s.slug === slug);
    if (!story) {
        req.flash("error", "Article not found.");
        return res.redirect("/stories");
    }
    const otherStories = TRAVEL_STORIES.filter(s => s.slug !== slug);
    res.render("pages/story-detail.ejs", { story, otherStories });
};

// 6. Privacy Policy: GET /privacy
module.exports.renderPrivacy = (req, res) => {
    res.render("pages/privacy.ejs");
};

// 7. Terms of Service: GET /terms
module.exports.renderTerms = (req, res) => {
    res.render("pages/terms.ejs");
};

// 8. Sitemap (HTML): GET /sitemap
module.exports.renderSitemap = async (req, res) => {
    const listings = await Listing.find({}).select("title location country category _id").sort({ _id: -1 });
    
    // Distinct categories
    const categories = [...new Set(listings.map(l => l.category).filter(Boolean))];
    
    // Distinct locations
    const locations = [...new Set(listings.map(l => `${l.location}, ${l.country}`).filter(Boolean))].slice(0, 12);

    res.render("pages/sitemap.ejs", {
        listings: listings.slice(0, 24),
        totalListings: listings.length,
        categories,
        locations
    });
};

// 8b. Sitemap (XML for search engines): GET /sitemap.xml
module.exports.renderSitemapXml = async (req, res) => {
    const baseUrl = `${req.protocol}://${req.get("host")}`;
    const listings = await Listing.find({}).select("_id updatedAt").sort({ _id: -1 });

    const staticRoutes = [
        "",
        "/listings",
        "/about",
        "/careers",
        "/press",
        "/stories",
        "/company-details",
        "/help",
        "/protection",
        "/anti-discrimination",
        "/accessibility",
        "/cancellation-options",
        "/privacy",
        "/terms",
        "/sitemap"
    ];

    let xml = `<?xml version="1.0" encoding="UTF-8"?>\n`;
    xml += `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n`;

    // Static pages
    staticRoutes.forEach(r => {
        xml += `  <url>\n`;
        xml += `    <loc>${baseUrl}${r}</loc>\n`;
        xml += `    <changefreq>daily</changefreq>\n`;
        xml += `    <priority>${r === "" ? "1.0" : "0.8"}</priority>\n`;
        xml += `  </url>\n`;
    });

    // Listings
    listings.forEach(l => {
        xml += `  <url>\n`;
        xml += `    <loc>${baseUrl}/listings/${l._id}</loc>\n`;
        xml += `    <changefreq>weekly</changefreq>\n`;
        xml += `    <priority>0.7</priority>\n`;
        xml += `  </url>\n`;
    });

    xml += `</urlset>`;

    res.header("Content-Type", "application/xml");
    res.send(xml);
};

// 9. Company Details: GET /company-details
module.exports.renderCompanyDetails = (req, res) => {
    res.render("pages/company-details.ejs");
};

// 10. Help Center: GET /help
module.exports.renderHelp = (req, res) => {
    res.render("pages/help.ejs");
};

// 11. WanderCover Protection: GET /protection
module.exports.renderProtection = (req, res) => {
    res.render("pages/protection.ejs");
};

// 12. Anti-discrimination Policy: GET /anti-discrimination
module.exports.renderAntiDiscrimination = (req, res) => {
    res.render("pages/anti-discrimination.ejs");
};

// 13. Disability Support: GET /accessibility
module.exports.renderAccessibility = (req, res) => {
    res.render("pages/accessibility.ejs");
};

// 14. Cancellation Options: GET /cancellation-options
module.exports.renderCancellationOptions = (req, res) => {
    res.render("pages/cancellation-options.ejs");
};
