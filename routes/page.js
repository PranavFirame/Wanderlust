const express = require("express");
const router = express.Router();
const wrapAsync = require("../utils/wrapAsync");
const pagesController = require("../controllers/pages");

// Root Homepage: GET /
router.get("/", wrapAsync(pagesController.renderHome));

// Company and Community
router.get("/about", pagesController.renderAbout);
router.get("/careers", pagesController.renderCareers);
router.get("/press", pagesController.renderPress);
router.get("/stories", pagesController.renderStories);
router.get("/stories/:slug", pagesController.renderStoryDetail);

// Legal and Company Information
router.get("/privacy", pagesController.renderPrivacy);
router.get("/terms", pagesController.renderTerms);
router.get("/sitemap", wrapAsync(pagesController.renderSitemap));
router.get("/sitemap.xml", wrapAsync(pagesController.renderSitemapXml));
router.get("/company-details", pagesController.renderCompanyDetails);

// Help, Protection, and Policies
router.get("/help", pagesController.renderHelp);
router.get("/protection", pagesController.renderProtection);
router.get("/anti-discrimination", pagesController.renderAntiDiscrimination);
router.get("/accessibility", pagesController.renderAccessibility);
router.get("/cancellation-options", pagesController.renderCancellationOptions);

module.exports = router;
