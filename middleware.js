const Listing = require("./models/listing");
const Review = require("./models/review");
const Booking = require("./models/booking");
const { listingSchema, reviewSchema, bookingSchema } = require("./schema.js");
const ExpressError = require("./utils/ExpressError.js");

module.exports.isLoggedIn = (req, res, next) => {
    if (!req.isAuthenticated()) {
        req.session.redirectUrl = req.originalUrl;
        req.flash("error", "You must be signed in to perform this action!");
        return res.redirect("/login");
    }
    next();
};

module.exports.saveRedirectUrl = (req, res, next) => {
    if (req.session.redirectUrl) {
        res.locals.redirectUrl = req.session.redirectUrl;
    }
    next();
};

module.exports.isAdmin = (req, res, next) => {
    if (!req.isAuthenticated()) {
        req.session.redirectUrl = req.originalUrl;
        req.flash("error", "Please sign in as administrator.");
        return res.redirect("/login");
    }
    if (req.user.role === "admin" || req.user.username === "admin") {
        return next();
    }
    req.flash("error", "Access denied: Administrator privileges required.");
    return res.redirect("/listings");
};

module.exports.isOwner = async (req, res, next) => {
    let { id } = req.params;
    let listing = await Listing.findById(id);
    if (!listing) {
        req.flash("error", "Listing not found!");
        return res.redirect("/listings");
    }
    const isHostOwner = listing.owner && listing.owner.equals(res.locals.currUser._id);
    const isPlatformAdmin = res.locals.currUser.role === "admin" || res.locals.currUser.username === "admin";
    if (!isHostOwner && !isPlatformAdmin) {
        req.flash("error", "You do not have permission to modify this listing!");
        return res.redirect(`/listings/${id}`);
    }
    next();
};

module.exports.validateListing = (req, res, next) => {
    let { error } = listingSchema.validate(req.body);
    if (error) {
        let errMsg = error.details.map((el) => el.message).join(", ");
        throw new ExpressError(400, errMsg);
    } else {
        next();
    }
};

module.exports.validateReview = (req, res, next) => {
    let { error } = reviewSchema.validate(req.body);
    if (error) {
        let errMsg = error.details.map((el) => el.message).join(", ");
        throw new ExpressError(400, errMsg);
    } else {
        next();
    }
};

module.exports.validateBooking = (req, res, next) => {
    let { error } = bookingSchema.validate(req.body);
    if (error) {
        let errMsg = error.details.map((el) => el.message).join(", ");
        throw new ExpressError(400, errMsg);
    } else {
        next();
    }
};

module.exports.isReviewAuthor = async (req, res, next) => {
    let { id, reviewId } = req.params;
    let review = await Review.findById(reviewId);
    if (!review) {
        req.flash("error", "Review not found!");
        return res.redirect(`/listings/${id}`);
    }
    const isAuthor = review.author && review.author.equals(res.locals.currUser._id);
    const isPlatformAdmin = res.locals.currUser.role === "admin" || res.locals.currUser.username === "admin";
    if (!isAuthor && !isPlatformAdmin) {
        req.flash("error", "You do not have permission to delete this review!");
        return res.redirect(`/listings/${id}`);
    }
    next();
};

module.exports.isBookingUserOrHost = async (req, res, next) => {
    let { id } = req.params;
    let booking = await Booking.findById(id).populate("listing");
    if (!booking) {
        req.flash("error", "Booking not found!");
        return res.redirect("/trips");
    }
    const isBooker = booking.user.equals(res.locals.currUser._id);
    const isHost = booking.listing && booking.listing.owner && booking.listing.owner.equals(res.locals.currUser._id);
    const isPlatformAdmin = res.locals.currUser.role === "admin" || res.locals.currUser.username === "admin";

    if (!isBooker && !isHost && !isPlatformAdmin) {
        req.flash("error", "You do not have permission to access this reservation!");
        return res.redirect("/trips");
    }
    req.booking = booking;
    next();
};