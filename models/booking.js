const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const bookingSchema = new Schema({
    listing: {
        type: Schema.Types.ObjectId,
        ref: "Listing",
        required: true,
    },
    user: {
        type: Schema.Types.ObjectId,
        ref: "User",
        required: true,
    },
    checkIn: {
        type: Date,
        required: true,
    },
    checkOut: {
        type: Date,
        required: true,
    },
    totalNights: {
        type: Number,
        required: true,
        min: 1,
    },
    guests: {
        type: Number,
        required: true,
        min: 1,
    },
    nightlyRate: {
        type: Number,
        required: true,
    },
    subtotal: {
        type: Number,
        required: true,
    },
    cleaningFee: {
        type: Number,
        default: 850,
    },
    serviceFee: {
        type: Number,
        default: 1200,
    },
    taxes: {
        type: Number,
        default: 0,
    },
    totalPrice: {
        type: Number,
        required: true,
    },
    status: {
        type: String,
        enum: ["confirmed", "cancelled", "completed"],
        default: "confirmed",
    },
    specialRequests: {
        type: String,
        default: "",
    },
    createdAt: {
        type: Date,
        default: Date.now,
    }
});

// Index to quickly search bookings by user, listing, and date range
bookingSchema.index({ listing: 1, status: 1, checkIn: 1, checkOut: 1 });
bookingSchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.model("Booking", bookingSchema);
