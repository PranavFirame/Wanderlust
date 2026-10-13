const User = require("../models/user");
const Listing = require("../models/listing");
const Booking = require("../models/booking");
const Review = require("../models/review");

module.exports.renderDashboard = async (req, res) => {
    const [users, listings, bookings, reviews] = await Promise.all([
        User.find({}).sort({ _id: -1 }),
        Listing.find({}).populate("owner", "username email").sort({ _id: -1 }),
        Booking.find({}).populate("listing", "title location price").populate("user", "username email").sort({ createdAt: -1 }),
        Review.find({}).populate("author", "username email").sort({ createdAt: -1 })
    ]);

    const totalRevenue = bookings.reduce((sum, b) => b.status === "confirmed" || b.status === "completed" ? sum + b.totalPrice : sum, 0);

    res.render("admin/dashboard.ejs", {
        users,
        listings,
        bookings,
        reviews,
        stats: {
            totalUsers: users.length,
            totalListings: listings.length,
            totalBookings: bookings.length,
            totalReviews: reviews.length,
            totalRevenue
        }
    });
};

module.exports.deleteUser = async (req, res) => {
    const { id } = req.params;
    if (id === req.user._id.toString()) {
        req.flash("error", "You cannot delete your own administrator account.");
        return res.redirect("/admin/dashboard");
    }
    await User.findByIdAndDelete(id);
    req.flash("success", "User deleted successfully.");
    res.redirect("/admin/dashboard");
};

module.exports.deleteListing = async (req, res) => {
    const { id } = req.params;
    await Listing.findByIdAndDelete(id);
    req.flash("success", "Listing removed by administrator.");
    res.redirect("/admin/dashboard");
};

module.exports.deleteReview = async (req, res) => {
    const { id } = req.params;
    await Review.findByIdAndDelete(id);
    // Remove from listing reviews array
    await Listing.updateMany({}, { $pull: { reviews: id } });
    req.flash("success", "Review removed by administrator.");
    res.redirect("/admin/dashboard");
};
