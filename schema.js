const Joi = require("joi");

module.exports.listingSchema = Joi.object({
    listing: Joi.object({
        title: Joi.string().trim().required(),
        category: Joi.string().required(),
        description: Joi.string().trim().required(),
        country: Joi.string().trim().required(),
        location: Joi.string().trim().required(),
        price: Joi.number().required().min(0),
        guests: Joi.number().min(1).optional(),
        bedrooms: Joi.number().min(1).optional(),
        beds: Joi.number().min(1).optional(),
        baths: Joi.number().min(1).optional(),
        amenities: Joi.any().optional(),
        image: Joi.any().allow("", null),
        imageUrl: Joi.string().allow("", null)
    }).unknown(true).required()
});

module.exports.reviewSchema = Joi.object({
    review: Joi.object({
        rating: Joi.number().required().min(1).max(5),
        comment: Joi.string().trim().required(),
    }).required()
});

module.exports.bookingSchema = Joi.object({
    booking: Joi.object({
        checkIn: Joi.date().required(),
        checkOut: Joi.date().greater(Joi.ref("checkIn")).required(),
        guests: Joi.number().integer().min(1).required(),
        specialRequests: Joi.string().allow("", null).optional(),
    }).unknown(true).required()
});