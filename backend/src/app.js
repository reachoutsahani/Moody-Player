const express = require("express");
const cors = require("cors");
const songRoutes = require("./routes/song.routes");

const app = express();

// 🔥 SIMPLE CORS (No confusion)
app.use(cors());

// Body parser
app.use(express.json());

// Test route (optional but useful)
app.get("/", (req, res) => {
  res.send("Moody Player API Running 🚀");
});

// Songs route
app.use("/songs", songRoutes);

module.exports = app;