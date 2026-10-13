const User = require("../models/user");
const Listing = require("../models/listing");

function computeRatingStats(listing) {
    if (!listing.reviews || listing.reviews.length === 0) {
        return { average: null, count: 0, display: "New" };
    }
    const sum = listing.reviews.reduce((acc, r) => acc + (Number(r.rating) || 0), 0);
    const avg = (sum / listing.reviews.length).toFixed(2);
    return { average: Number(avg), count: listing.reviews.length, display: avg };
}

module.exports.toggleWishlist = async (req, res) => {
    const { id } = req.params;
    const user = await User.findById(req.user._id);

    const listingIndex = user.wishlist.findIndex(item => item.toString() === id);
    let isFavorited = false;

    if (listingIndex > -1) {
        // Remove from wishlist
        user.wishlist.splice(listingIndex, 1);
        isFavorited = false;
    } else {
        // Add to wishlist
        user.wishlist.push(id);
        isFavorited = true;
    }

    await user.save();

    // Support both AJAX JSON response and standard form submission
    if (req.xhr || req.headers.accept?.indexOf("json") > -1) {
        return res.json({ success: true, isFavorited, count: user.wishlist.length });
    }

    req.flash("success", isFavorited ? "Saved to your wishlist!" : "Removed from your wishlist.");
    res.redirect(req.get("referer") || "/wishlist");
};

module.exports.indexWishlist = async (req, res) => {
    const user = await User.findById(req.user._id).populate({
        path: "wishlist",
        populate: { path: "reviews" }
    });

    const savedListings = (user.wishlist || []).map(l => {
        l.ratingStats = computeRatingStats(l);
        return l;
    });

    res.render("users/wishlist.ejs", { savedListings });
};
