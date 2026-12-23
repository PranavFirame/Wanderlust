if (process.env.NODE_ENV != "production") {
    require("dotenv").config();
}

const dns = require("dns");
try {
    dns.setServers(["8.8.8.8", "1.1.1.1"]);
} catch (e) {
    // Keep system DNS if setServers is restricted
}

const express = require("express");
const app = express();
const mongoose = require("mongoose");
const path = require("path");
const methodOverride = require("method-override");
const ejsMate = require("ejs-mate");
const ExpressError = require("./utils/ExpressError.js");
const session = require("express-session");
const MongoStore = require("connect-mongo");
const flash = require("connect-flash");
const passport = require("passport");
const LocalStrategy = require("passport-local");
const User = require("./models/user.js");

const pageRouter = require("./routes/page.js");
const listingRouter = require("./routes/listing.js");
const reviewRouter = require("./routes/review.js");
const userRouter = require("./routes/user.js");
const bookingRouter = require("./routes/booking.js");
const wishlistRouter = require("./routes/wishlist.js");
const hostRouter = require("./routes/host.js");
const adminRouter = require("./routes/admin.js");

const dbUrl = process.env.ATLASDB_URL || "mongodb://127.0.0.1:27017/wanderlust";
const secret = process.env.SECRET || "mysupersecretcode";

main()
    .then(() => {
        console.log("Connected to MongoDB");
    })
    .catch((err) => {
        console.error("MongoDB Connection Error:", err.message);
    });

async function main() {
    await mongoose.connect(dbUrl);
}

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(methodOverride("_method"));
app.engine("ejs", ejsMate);
app.use(express.static(path.join(__dirname, "/public")));

// Lightweight health check endpoint (placed before session middleware to avoid creating DB sessions on pings)
app.get("/health", (req, res) => {
    res.status(200).json({ status: "ok" });
});

const store = MongoStore.create({
    mongoUrl: dbUrl,
    crypto: {
        secret: secret,
    },
    touchAfter: 24 * 3600,
});

store.on("error", (err) => {
    console.error("Error on MONGO SESSION STORE:", err.message);
});

const sessionOptions = {
    store,
    secret: secret,
    resave: false,
    saveUninitialized: true,
    cookie: {
        expires: Date.now() + 7 * 24 * 60 * 60 * 1000,
        maxAge: 7 * 24 * 60 * 60 * 1000,
        httpOnly: true,
    },
};

app.use(session(sessionOptions));
app.use(flash());

app.use(passport.initialize());
app.use(passport.session());
passport.use(new LocalStrategy(User.authenticate()));

passport.serializeUser(User.serializeUser());
passport.deserializeUser(User.deserializeUser());

app.use((req, res, next) => {
    res.locals.success = req.flash("success");
    res.locals.error = req.flash("error");
    res.locals.currUser = req.user;
    res.locals.isAdmin = req.user && (req.user.role === "admin" || req.user.username === "admin");
    next();
});

// Mount Routes
app.use("/", pageRouter);
app.use("/listings", listingRouter);
app.use("/listings/:id/reviews", reviewRouter);
app.use("/", bookingRouter);
app.use("/", wishlistRouter);
app.use("/host", hostRouter);
app.use("/admin", adminRouter);
app.use("/", userRouter);

// 404 Handler
app.all("*", (req, res, next) => {
    next(new ExpressError(404, "Page Not Found"));
});

// Global Error Handler
app.use((err, req, res, next) => {
    let { statusCode = 500, message = "Something went wrong!" } = err;
    res.status(statusCode).render("error.ejs", { message });
});

const port = process.env.PORT || 8080;
app.listen(port, () => {
    console.log(`Server is listening on port ${port}`);

    // Keep Render free-tier web service awake by pinging its public /health endpoint every 10 minutes
    const externalUrl = process.env.RENDER_EXTERNAL_URL;
    if (externalUrl) {
        const healthUrl = `${externalUrl.replace(/\/$/, "")}/health`;
        const TEN_MINUTES_MS = 10 * 60 * 1000;
        setInterval(() => {
            fetch(healthUrl)
                .then((res) => {
                    if (!res.ok) {
                        console.warn(`Keep-alive ping returned ${res.status}`);
                    }
                })
                .catch((err) => {
                    console.warn("Keep-alive ping failed:", err.message);
                });
        }, TEN_MINUTES_MS);
    }
});
