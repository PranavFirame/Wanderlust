const express = require("express");
const router = express.Router();
const wrapAsync = require("../utils/wrapAsync");
const { isLoggedIn } = require("../middleware");
const wishlistController = require("../controllers/wishlist");

router.get("/wishlist", isLoggedIn, wrapAsync(wishlistController.indexWishlist));
router.post("/wishlist/:id", isLoggedIn, wrapAsync(wishlistController.toggleWishlist));

module.exports = router;
