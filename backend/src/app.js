const express = require("express");
const songRoutes = require("./routes/song.routes.js");

const app = express();
app.use(express.json());

// 👇 Yaha change karo
app.use('/api', songRoutes);

module.exports = app;