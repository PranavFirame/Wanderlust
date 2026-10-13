const express = require("express");
const router = express.Router();
const wrapAsync = require("../utils/wrapAsync");
const { isLoggedIn, validateBooking } = require("../middleware");
const bookingController = require("../controllers/bookings");

// Create booking for a listing: POST /listings/:id/book
router.post("/listings/:id/book", isLoggedIn, validateBooking, wrapAsync(bookingController.createBooking));

// User Trips: GET /trips
router.get("/trips", isLoggedIn, wrapAsync(bookingController.indexUserTrips));

// Cancel booking: POST /bookings/:id/cancel
router.post("/bookings/:id/cancel", isLoggedIn, wrapAsync(bookingController.cancelBooking));

module.exports = router;
