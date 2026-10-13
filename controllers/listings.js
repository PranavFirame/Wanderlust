const Listing = require("../models/listing");
const Booking = require("../models/booking");
const { geocodeAddress } = require("../utils/geocode");

// Helper: Calculate real rating stats for a listing
function computeRatingStats(listing) {
    if (!listing.reviews || listing.reviews.length === 0) {
        return { average: null, count: 0, display: "New" };
    }
    const sum = listing.reviews.reduce((acc, r) => acc + (Number(r.rating) || 0), 0);
    const avg = (sum / listing.reviews.length).toFixed(2);
    return { average: Number(avg), count: listing.reviews.length, display: avg };
}

module.exports.index = async (req, res) => {
    const { search, category, minPrice, maxPrice, guests, sort } = req.query;
    let filter = {};
    let searchQuery = "";

    // 1. Destination / text search
    if (search && search.trim()) {
        searchQuery = search.trim();
        const safeRegex = new RegExp(searchQuery.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, "\\$&"), "i");
        filter.$or = [
            { title: safeRegex },
            { location: safeRegex },
            { country: safeRegex },
            { category: safeRegex }
        ];
    }

    // 2. Category filter
    if (category && category !== "All") {
        filter.category = new RegExp(`^${category.trim()}$`, "i");
    }

    // 3. Price range filter
    if (minPrice || maxPrice) {
        filter.price = {};
        if (minPrice && !isNaN(minPrice)) {
            filter.price.$gte = Number(minPrice);
        }
        if (maxPrice && !isNaN(maxPrice)) {
            filter.price.$lte = Number(maxPrice);
        }
    }

    // 4. Guest capacity filter
    if (guests && !isNaN(guests)) {
        filter.guests = { $gte: Number(guests) };
    }

    // 5. Query execution with reviews populated for real rating calculations
    let query = Listing.find(filter).populate("reviews");

    // Sorting
    if (sort === "price_asc") {
        query = query.sort({ price: 1 });
    } else if (sort === "price_desc") {
        query = query.sort({ price: -1 });
    } else if (sort === "newest") {
        query = query.sort({ _id: -1 });
    }

    let allListings = await query.exec();

    // Attach computed real rating stats to each listing
    allListings = allListings.map(l => {
        const stats = computeRatingStats(l);
        l.ratingStats = stats;
        return l;
    });

    // If sorted by rating, sort in-memory by computed average
    if (sort === "rating") {
        allListings.sort((a, b) => {
            const rA = a.ratingStats.average !== null ? a.ratingStats.average : 0;
            const rB = b.ratingStats.average !== null ? b.ratingStats.average : 0;
            return rB - rA;
        });
    }

    // Pass user wishlist array for instant heart icon states
    let userWishlist = [];
    if (req.user && req.user.wishlist) {
        userWishlist = req.user.wishlist.map(id => id.toString());
    }

    res.render("listings/index.ejs", {
        allListings,
        searchQuery,
        activeCategory: category || "All",
        minPrice: minPrice || "",
        maxPrice: maxPrice || "",
        guestCount: guests || "",
        sortBy: sort || "",
        userWishlist
    });
};

module.exports.renderNewForm = (req, res) => {
    res.render("listings/new.ejs");
};

module.exports.showListing = async (req, res) => {
    let { id } = req.params;
    const listing = await Listing.findById(id)
        .populate({
            path: "reviews",
            populate: { path: "author" }
        })
        .populate("owner");

    if (!listing) {
        req.flash("error", "The listing you requested does not exist.");
        return res.redirect("/listings");
    }

    // Attach calculated real rating stats
    listing.ratingStats = computeRatingStats(listing);

    // Fetch existing confirmed bookings to block reserved date ranges on calendar
    const existingBookings = await Booking.find({
        listing: listing._id,
        status: { $ne: "cancelled" },
        checkOut: { $gte: new Date() }
    }).select("checkIn checkOut -_id");

    const reservedRanges = existingBookings.map(b => ({
        from: b.checkIn.toISOString().split("T")[0],
        to: b.checkOut.toISOString().split("T")[0]
    }));

    // Wishlist status for current user
    let isWishlisted = false;
    if (req.user && req.user.wishlist) {
        isWishlisted = req.user.wishlist.some(wId => wId.toString() === listing._id.toString());
    }

    res.render("listings/show.ejs", {
        listing,
        reservedRanges: JSON.stringify(reservedRanges),
        isWishlisted
    });
};

module.exports.createListing = async (req, res, next) => {
    let url = "";
    let filename = "listingimage";

    // 1. File uploaded
    if (req.file) {
        if (req.file.path && req.file.path.startsWith("http")) {
            url = req.file.path;
        } else if (req.file.filename) {
            url = "/uploads/" + req.file.filename;
        }
        filename = req.file.filename || "uploaded_file";
    }

    // 2. URL provided
    if (!url) {
        const potentialUrl =
            (req.body.listing && req.body.listing.imageUrl) ||
            (req.body.listing && typeof req.body.listing.image === "string" && req.body.listing.image) ||
            req.body.imageUrl ||
            req.body.image;

        if (potentialUrl && typeof potentialUrl === "string" && potentialUrl.trim().length > 0) {
            url = potentialUrl.trim();
            filename = "custom_url";
        }
    }

    // 3. Fallback
    if (!url) {
        url = "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1200&q=80";
    }

    const listingData = { ...req.body.listing };

    // Format amenities
    if (listingData.amenities && typeof listingData.amenities === "string") {
        listingData.amenities = listingData.amenities.split(",").map(a => a.trim()).filter(Boolean);
    }

    const newListing = new Listing(listingData);
    newListing.owner = req.user._id;
    newListing.image = { url, filename };

    const coordinates = await geocodeAddress(listingData.location, listingData.country);
    newListing.geometry = {
        type: "Point",
        coordinates: coordinates
    };

    await newListing.save();
    req.flash("success", "Listing successfully published!");
    res.redirect(`/listings/${newListing._id}`);
};

module.exports.renderEditForm = async (req, res) => {
    let { id } = req.params;
    const listing = await Listing.findById(id);
    if (!listing) {
        req.flash("error", "The listing you requested does not exist.");
        return res.redirect("/listings");
    }

    let originalImageUrl = "";
    if (listing.image) {
        if (typeof listing.image === "string") {
            originalImageUrl = listing.image;
        } else if (listing.image.url) {
            originalImageUrl = listing.image.url;
        }
    }
    res.render("listings/edit.ejs", { listing, originalImageUrl });
};

module.exports.updateListing = async (req, res) => {
    let { id } = req.params;
    const updateData = { ...req.body.listing };

    // Format amenities
    if (updateData.amenities && typeof updateData.amenities === "string") {
        updateData.amenities = updateData.amenities.split(",").map(a => a.trim()).filter(Boolean);
    }

    let listing = await Listing.findByIdAndUpdate(id, updateData, { new: true });
    if (!listing) {
        req.flash("error", "Listing not found.");
        return res.redirect("/listings");
    }

    let updatedUrl = "";
    let updatedFilename = "";

    if (req.file) {
        if (req.file.path && req.file.path.startsWith("http")) {
            updatedUrl = req.file.path;
        } else if (req.file.filename) {
            updatedUrl = "/uploads/" + req.file.filename;
        }
        updatedFilename = req.file.filename || "updated_file";
    } else {
        const potentialUrl =
            (req.body.listing && req.body.listing.imageUrl) ||
            (req.body.listing && typeof req.body.listing.image === "string" && req.body.listing.image) ||
            req.body.imageUrl ||
            req.body.image;

        if (potentialUrl && typeof potentialUrl === "string" && potentialUrl.trim().length > 0) {
            updatedUrl = potentialUrl.trim();
            updatedFilename = "custom_url";
        }
    }

    if (updatedUrl) {
        listing.image = { url: updatedUrl, filename: updatedFilename };
        await listing.save();
    }

    if (req.body.listing && (req.body.listing.location || req.body.listing.country)) {
        const coordinates = await geocodeAddress(listing.location, listing.country);
        listing.geometry = {
            type: "Point",
            coordinates: coordinates
        };
        await listing.save();
    }

    req.flash("success", "Listing successfully updated!");
    res.redirect(`/listings/${id}`);
};

module.exports.destroyListing = async (req, res) => {
    let { id } = req.params;
    await Listing.findByIdAndDelete(id);
    req.flash("success", "Listing deleted successfully!");
    res.redirect("/listings");
};