const mongoose = require("mongoose");
const Schema = mongoose.Schema;
const Review = require("./review.js");
const User = require("./user.js");

const listingSchema = new Schema({
    title: {
        type: String,
        required: true,
        trim: true,
    },
    description: {
        type: String,
        trim: true,
    },
    image: {
        url: String,
        filename: String,
    },
    price: {
        type: Number,
        required: true,
        min: 0,
    },
    location: {
        type: String,
        required: true,
        trim: true,
    },
    country: {
        type: String,
        required: true,
        trim: true,
    },
    category: {
        type: String,
        required: true,
        enum: [
            "Trending",
            "Beachfront",
            "Rooms",
            "Iconic Cities",
            "Mountains",
            "Castles",
            "Amazing pools",
            "Camping",
            "Farms",
            "Arctic",
            "Domes",
            "Boats",
            "Urban"
        ],
        default: "Trending"
    },
    guests: {
        type: Number,
        default: 4,
        min: 1
    },
    bedrooms: {
        type: Number,
        default: 2,
        min: 1
    },
    beds: {
        type: Number,
        default: 2,
        min: 1
    },
    baths: {
        type: Number,
        default: 2,
        min: 1
    },
    amenities: {
        type: [String],
        default: ["Wifi", "Kitchen", "Air conditioning", "Free parking", "TV"]
    },
    reviews: [
        {
            type: Schema.Types.ObjectId,
            ref: "Review",
        },
    ],
    owner: {
        type: Schema.Types.ObjectId,
        ref: "User",
    },
    geometry: {
        type: {
            type: String,
            enum: ['Point'],
            default: 'Point'
        },
        coordinates: {
            type: [Number],
            default: [77.2090, 28.6139]
        }
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

// Calculate average rating dynamically from reviews array
listingSchema.methods.getRatingStats = function () {
    if (!this.reviews || this.reviews.length === 0) {
        return { average: null, count: 0 };
    }
    const populated = this.reviews.every(r => typeof r === "object" && r.rating !== undefined);
    if (!populated) {
        return { average: null, count: this.reviews.length };
    }
    const sum = this.reviews.reduce((acc, r) => acc + (Number(r.rating) || 0), 0);
    const avg = (sum / this.reviews.length).toFixed(2);
    return { average: Number(avg), count: this.reviews.length };
};

// Cascading delete for reviews when listing is deleted
listingSchema.post("findOneAndDelete", async (listing) => {
    if (listing) {
        await Review.deleteMany({ _id: { $in: listing.reviews } });
    }
});

// Index fields for fast search and filtering
listingSchema.index({ title: "text", location: "text", country: "text" });
listingSchema.index({ category: 1, price: 1 });

const Listing = mongoose.model("Listing", listingSchema);
module.exports = Listing;