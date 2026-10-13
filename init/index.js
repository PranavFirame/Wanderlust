const dns = require("dns");
try {
  dns.setServers(["8.8.8.8", "1.1.1.1"]);
} catch (e) {}

if (process.env.NODE_ENV !== "production") {
  require("dotenv").config({ path: require("path").join(__dirname, "../.env") });
}

const mongoose = require("mongoose");
const initData = require("./data.js");
const Listing = require("../models/listing.js");
const User = require("../models/user.js");

const MONGO_URL = process.env.ATLASDB_URL || "mongodb://127.0.0.1:27017/wanderlust";

async function main() {
  await mongoose.connect(MONGO_URL);
}

const initDB = async () => {
  const ownerId = "6756eb34fd1d8b85e449e576";
  let ownerUser = await User.findById(ownerId);
  if (!ownerUser) {
    const admin = new User({
      _id: new mongoose.Types.ObjectId(ownerId),
      email: "admin@wanderlust.com",
      username: "admin",
      role: "admin"
    });
    await User.register(admin, "admin123");
    console.log("Default admin owner created");
  } else if (ownerUser.role !== "admin") {
    ownerUser.role = "admin";
    await ownerUser.save();
  }

  const existingCount = await Listing.countDocuments();
  if (existingCount === 0) {
    const formattedData = initData.data.map((obj) => ({
      ...obj,
      owner: ownerId,
      guests: obj.guests || 4,
      bedrooms: obj.bedrooms || 2,
      beds: obj.beds || 2,
      baths: obj.baths || 2,
      amenities: obj.amenities || ["Wifi", "Kitchen", "Air conditioning", "Free parking", "TV"]
    }));
    await Listing.insertMany(formattedData);
    console.log("Database initialized with sample listings.");
  } else {
    console.log(`Database already has ${existingCount} listings. Preserving existing records.`);
  }
};

main()
  .then(async () => {
    console.log("Connected to DB");
    await initDB();
    await mongoose.disconnect();
    console.log("Disconnected from DB");
  })
  .catch((err) => {
    console.error("DB Initialization Error:", err);
  });