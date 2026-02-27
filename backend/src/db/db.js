const mongoose = require("mongoose");

const connectDb = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("mongodb Connected");
  } catch (error) {
    console.error("DB ERROR:", error);
    process.exit(1);
  }
};

module.exports = connectDb;