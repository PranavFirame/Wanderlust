const Booking = require("../models/booking");
const Listing = require("../models/listing");

module.exports.createBooking = async (req, res) => {
    const { id } = req.params;
    const listing = await Listing.findById(id);
    if (!listing) {
        req.flash("error", "The listing you are trying to book could not be found.");
        return res.redirect("/listings");
    }

    // Host cannot book their own property
    if (listing.owner && listing.owner.equals(req.user._id)) {
        req.flash("error", "You cannot book your own property listing!");
        return res.redirect(`/listings/${id}`);
    }

    const { checkIn, checkOut, guests, specialRequests } = req.body.booking || {};

    if (!checkIn || !checkOut) {
        req.flash("error", "Please provide both check-in and checkout dates.");
        return res.redirect(`/listings/${id}`);
    }

    const inDate = new Date(checkIn);
    const outDate = new Date(checkOut);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (isNaN(inDate.getTime()) || isNaN(outDate.getTime())) {
        req.flash("error", "Invalid check-in or checkout date format.");
        return res.redirect(`/listings/${id}`);
    }

    if (inDate < today) {
        req.flash("error", "Check-in date cannot be in the past.");
        return res.redirect(`/listings/${id}`);
    }

    if (outDate <= inDate) {
        req.flash("error", "Checkout date must be at least one day after check-in.");
        return res.redirect(`/listings/${id}`);
    }

    const guestCount = parseInt(guests, 10) || 1;
    const maxCapacity = listing.guests || 8;
    if (guestCount < 1 || guestCount > maxCapacity) {
        req.flash("error", `Guest count must be between 1 and ${maxCapacity}.`);
        return res.redirect(`/listings/${id}`);
    }

    // Server-side concurrency & overlap validation
    const overlapConflict = await Booking.findOne({
        listing: listing._id,
        status: { $ne: "cancelled" },
        $and: [
            { checkIn: { $lt: outDate } },
            { checkOut: { $gt: inDate } }
        ]
    });

    if (overlapConflict) {
        req.flash("error", "This property is already reserved for the selected dates. Please select different dates.");
        return res.redirect(`/listings/${id}`);
    }

    // Calculate nights & verified price breakdown
    const diffTime = outDate.getTime() - inDate.getTime();
    const totalNights = Math.max(1, Math.round(diffTime / (1000 * 60 * 60 * 24)));
    const nightlyRate = listing.price || 0;
    const subtotal = nightlyRate * totalNights;
    const cleaningFee = 850;
    const serviceFee = 1200;
    const taxes = Math.round(subtotal * 0.18); // 18% GST
    const totalPrice = subtotal + cleaningFee + serviceFee + taxes;

    const newBooking = new Booking({
        listing: listing._id,
        user: req.user._id,
        checkIn: inDate,
        checkOut: outDate,
        totalNights,
        guests: guestCount,
        nightlyRate,
        subtotal,
        cleaningFee,
        serviceFee,
        taxes,
        totalPrice,
        status: "confirmed",
        specialRequests: (specialRequests || "").trim()
    });

    await newBooking.save();
    req.flash("success", "🎉 Reservation confirmed! Your trip has been booked.");
    res.redirect("/trips");
};

module.exports.indexUserTrips = async (req, res) => {
    const bookings = await Booking.find({ user: req.user._id })
        .populate("listing")
        .sort({ checkIn: -1 });

    const now = new Date();
    const upcomingBookings = [];
    const pastBookings = [];
    const cancelledBookings = [];

    bookings.forEach(b => {
        if (b.status === "cancelled") {
            cancelledBookings.push(b);
        } else if (new Date(b.checkOut) < now) {
            pastBookings.push(b);
        } else {
            upcomingBookings.push(b);
        }
    });

    res.render("users/trips.ejs", {
        upcomingBookings,
        pastBookings,
        cancelledBookings,
        totalCount: bookings.length
    });
};

module.exports.cancelBooking = async (req, res) => {
    const { id } = req.params;
    const booking = await Booking.findById(id);

    if (!booking) {
        req.flash("error", "Reservation not found.");
        return res.redirect("/trips");
    }

    const isOwner = booking.user.equals(req.user._id);
    const isAdmin = req.user.role === "admin" || req.user.username === "admin";

    if (!isOwner && !isAdmin) {
        req.flash("error", "You do not have permission to cancel this reservation.");
        return res.redirect("/trips");
    }

    if (booking.status === "cancelled") {
        req.flash("error", "This reservation has already been cancelled.");
        return res.redirect("/trips");
    }

    booking.status = "cancelled";
    await booking.save();

    req.flash("success", "Reservation cancelled successfully.");
    res.redirect("/trips");
};
