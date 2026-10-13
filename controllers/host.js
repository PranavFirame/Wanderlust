const Listing = require("../models/listing");
const Booking = require("../models/booking");

module.exports.renderDashboard = async (req, res) => {
    // 1. Fetch all listings owned by current user
    const myListings = await Listing.find({ owner: req.user._id })
        .populate("reviews")
        .sort({ _id: -1 });

    const myListingIds = myListings.map(l => l._id);

    // 2. Fetch all bookings made for current user's listings
    const hostBookings = await Booking.find({ listing: { $in: myListingIds } })
        .populate("listing")
        .populate("user", "username email avatar name")
        .sort({ checkIn: -1 });

    // 3. Calculate metrics from real persisted data
    const now = new Date();
    let totalRevenue = 0;
    let upcomingBookingsCount = 0;
    let completedBookingsCount = 0;
    let cancelledBookingsCount = 0;

    hostBookings.forEach(b => {
        if (b.status === "confirmed") {
            // Host earnings are subtotal + cleaning fee
            totalRevenue += (b.subtotal + (b.cleaningFee || 0));
            if (new Date(b.checkOut) >= now) {
                upcomingBookingsCount++;
            } else {
                completedBookingsCount++;
            }
        } else if (b.status === "completed") {
            totalRevenue += (b.subtotal + (b.cleaningFee || 0));
            completedBookingsCount++;
        } else if (b.status === "cancelled") {
            cancelledBookingsCount++;
        }
    });

    res.render("host/dashboard.ejs", {
        myListings,
        hostBookings,
        totalRevenue,
        upcomingBookingsCount,
        completedBookingsCount,
        cancelledBookingsCount,
        totalListingsCount: myListings.length
    });
};
