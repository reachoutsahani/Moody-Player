const express = require("express");
const multer = require("multer");
const axios = require("axios");

const router = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),
});

router.post("/songs", upload.single("audio"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "Audio file required" });
    }

    const base64File = req.file.buffer.toString("base64");

    const response = await axios.post(
      "https://upload.imagekit.io/api/v1/files/upload",
      {
        file: `data:${req.file.mimetype};base64,${base64File}`,
        fileName: req.file.originalname,
        folder: "moodyplayer",
      },
      {
        auth: {
          username: process.env.IMAGEKIT_PRIVATE_KEY,
          password: "",
        },
      }
    );

    return res.status(201).json({
      message: "Upload successful ✅",
      url: response.data.url,
    });

  } catch (error) {
    console.error("UPLOAD ERROR:", error.response?.data || error.message);
    return res.status(500).json({
      error: error.response?.data || "Upload failed",
    });
  }
});

module.exports = router;