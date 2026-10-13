const express = require("express");
const router = express.Router();
const wrapAsync = require("../utils/wrapAsync");
const { isAdmin } = require("../middleware");
const adminController = require("../controllers/admin");

router.get("/dashboard", isAdmin, wrapAsync(adminController.renderDashboard));
router.post("/users/:id/delete", isAdmin, wrapAsync(adminController.deleteUser));
router.post("/listings/:id/delete", isAdmin, wrapAsync(adminController.deleteListing));
router.post("/reviews/:id/delete", isAdmin, wrapAsync(adminController.deleteReview));

module.exports = router;
