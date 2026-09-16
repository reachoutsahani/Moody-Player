const express = require("express");
const multer = require("multer");
const uploadFile = require("../service/storage.service");
const songModel = require("../models/song.model");

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage() });

/* =========================
   CREATE SONG
========================= */
router.post("/", upload.single("audio"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "Audio file is required" });
    }

    const fileData = await uploadFile(req.file);

    const song = await songModel.create({
      title: req.body.title,
      artist: req.body.artist,
      audio: fileData.url,
      mood: req.body.mood.toLowerCase(), // 🔥 force lowercase
    });

    res.status(201).json({
      message: "Song created successfully",
      song,
    });

  } catch (error) {
    console.error("Create Song Error:", error);
    res.status(500).json({ message: error.message });
  }
});

/* =========================
   GET SONGS (CASE INSENSITIVE)
========================= */
router.get("/", async (req, res) => {
  try {
    const { mood } = req.query;

    console.log("Incoming mood:", mood);

    const songs = mood
      ? await songModel.find({
          mood: { $regex: new RegExp(`^${mood}$`, "i") }
        })
      : await songModel.find();

    console.log("Found songs:", songs);

    res.status(200).json({
      message: "Songs fetched successfully",
      songs
    });

  } catch (error) {
    console.error("Get Songs Error:", error);
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;