import { useEffect, useRef, useState } from "react";
import * as faceapi from "face-api.js";
import axios from "axios";
import "./App.css";

const BACKEND_URL = "https://moody-player-1-k6r3.onrender.com";

function App() {
  const videoRef = useRef(null);
  const audioRef = useRef(null);
  const detectingRef = useRef(false);
  const songsRef = useRef([]);

  const [songs, setSongs] = useState([]);
  const [playlist, setPlaylist] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);

  const [currentMood, setCurrentMood] = useState("Waiting...");
  const [modelsLoaded, setModelsLoaded] = useState(false);
  const [loading, setLoading] = useState(true);
  const [isDetecting, setIsDetecting] = useState(false);

  const [isPlaying, setIsPlaying] = useState(false);
  const [audioError, setAudioError] = useState("");
  const [message, setMessage] = useState("");

  const [search, setSearch] = useState("");
  const [activeNav, setActiveNav] = useState("Home");

  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);

  const [likedSongs, setLikedSongs] = useState([]);

  // =====================================================
  // INITIALIZE
  // =====================================================

  useEffect(() => {
    init();

    return () => {
      if (videoRef.current?.srcObject) {
        videoRef.current.srcObject
          .getTracks()
          .forEach((track) => track.stop());
      }

      if (audioRef.current) {
        audioRef.current.pause();
      }
    };
  }, []);

  // =====================================================
  // INIT
  // =====================================================

  const init = async () => {
    try {
      setLoading(true);

      await loadModels();
      await startCamera();
      await fetchSongs();

      setMessage(
        "Ready! Camera ke saamne dekho aur Detect Mood dabao."
      );
    } catch (error) {
      console.error("Initialization error:", error);
      setMessage("Player start karte time error aa gaya.");
    } finally {
      setLoading(false);
    }
  };

  // =====================================================
  // LOAD MODELS
  // =====================================================

  const loadModels = async () => {
    try {
      await faceapi.nets.tinyFaceDetector.loadFromUri("/models");
      await faceapi.nets.faceExpressionNet.loadFromUri("/models");

      setModelsLoaded(true);

      console.log("Face API models loaded ✅");
    } catch (error) {
      console.error("Model loading error:", error);

      setMessage(
        "Face models load nahi ho rahe. frontend/public/models check karo."
      );
    }
  };

  // =====================================================
  // CAMERA
  // =====================================================

  const startCamera = async () => {
    try {
      console.log("📷 Starting camera...");

      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error("Camera not supported by this browser");
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 640 },
          height: { ideal: 480 },
          facingMode: "user",
        },
        audio: false,
      });

      console.log("📷 Camera stream received:", stream);

      const video = videoRef.current;

      if (!video) {
        console.error("❌ Video element not found");
        stream.getTracks().forEach((track) => track.stop());
        throw new Error("Video element not found");
      }

      video.srcObject = stream;
      video.muted = true;
      video.playsInline = true;
      video.autoplay = true;

      await new Promise((resolve) => {
        if (video.readyState >= 1) {
          resolve();
        } else {
          video.onloadedmetadata = () => resolve();
        }
      });

      try {
        await video.play();
        console.log("📷 Camera video playing ✅");
      } catch (playError) {
        console.error("❌ Video play error:", playError);

        setTimeout(async () => {
          try {
            await video.play();
            console.log("📷 Camera retry successful ✅");
          } catch (retryError) {
            console.error("❌ Camera retry failed:", retryError);
            setMessage("Camera video start nahi hua. Page refresh karke try karo.");
          }
        }, 500);
      }

      setMessage(
        "Ready! Camera ke saamne dekho aur Detect Mood dabao."
      );
    } catch (error) {
      console.error("❌ Camera error:", error);

      if (error.name === "NotAllowedError") {
        setMessage(
          "Camera permission denied. Browser me Camera → Allow karo."
        );
      } else if (error.name === "NotFoundError") {
        setMessage(
          "Camera device nahi mila. Camera connected hai ya nahi check karo."
        );
      } else if (error.name === "NotReadableError") {
        setMessage(
          "Camera kisi aur app me use ho raha hai. Camera app/Zoom/Meet close karo."
        );
      } else {
        setMessage(`Camera start nahi hua: ${error.message}`);
      }
    }
  };

  // =====================================================
  // AUDIO URL
  // =====================================================

  const getAudioUrl = (song) => {
    if (!song) return "";

    const audio =
      song.audio ||
      song.audioUrl ||
      song.url ||
      song.file ||
      song.fileUrl ||
      "";

    if (!audio) return "";

    if (
      audio.startsWith("http://") ||
      audio.startsWith("https://") ||
      audio.startsWith("blob:")
    ) {
      return audio;
    }

    if (audio.startsWith("/")) {
      return `${BACKEND_URL}${audio}`;
    }

    return `${BACKEND_URL}/${audio}`;
  };

  // =====================================================
  // FETCH SONGS
  // =====================================================

  const fetchSongs = async () => {
    try {
      const res = await axios.get(`${BACKEND_URL}/songs`);

      console.log("Songs API response:", res.data);

      const fetchedSongs = Array.isArray(res.data?.songs)
        ? res.data.songs
        : Array.isArray(res.data)
        ? res.data
        : [];

      songsRef.current = fetchedSongs;
      setSongs(fetchedSongs);

      console.log("Songs received:", fetchedSongs);

      if (fetchedSongs.length === 0) {
        setMessage("Backend se koi song nahi mila.");
      } else {
        setMessage(`${fetchedSongs.length} songs loaded ✅`);
      }
    } catch (error) {
      console.error("Songs fetch error:", error);

      setMessage(
        "Songs load nahi ho rahe. Backend port 3000 check karo."
      );
    }
  };

  // =====================================================
  // MOOD SONGS
  // =====================================================

  const getMoodSongs = (mood) => {
    const allSongs = songsRef.current || [];

    return allSongs.filter((song) => {
      const songMood = String(song.mood || "")
        .trim()
        .toLowerCase();

      return songMood === mood;
    });
  };

  // =====================================================
  // MOOD INFO
  // =====================================================

  const getMoodInfo = (mood) => {
    const moods = {
      happy: {
        emoji: "😊",
        label: "Happy",
        description:
          "Let's keep the positive energy going.",
      },

      sad: {
        emoji: "😢",
        label: "Sad",
        description:
          "Something calm and comforting for you.",
      },

      angry: {
        emoji: "😠",
        label: "Angry",
        description:
          "Channel the energy with powerful music.",
      },

      surprised: {
        emoji: "😮",
        label: "Surprised",
        description:
          "Let's add some exciting energy.",
      },

      neutral: {
        emoji: "😐",
        label: "Neutral",
        description:
          "A balanced mood deserves balanced music.",
      },

      "No Face": {
        emoji: "👤",
        label: "No Face",
        description:
          "Please position your face in the camera.",
      },

      "Waiting...": {
        emoji: "✨",
        label: "Waiting...",
        description:
          "Detect your mood to build your playlist.",
      },
    };

    return (
      moods[mood] || {
        emoji: "🎵",
        label: mood,
        description: "Music for your current mood.",
      }
    );
  };

  // =====================================================
  // CHANGE PLAYLIST
  // =====================================================

  const changeSongAccordingToMood = (mood) => {
    const allSongs = songsRef.current || [];

    if (allSongs.length === 0) {
      setPlaylist([]);
      setMessage(
        "Database me koi song available nahi hai."
      );
      return;
    }

    const moodSongs = getMoodSongs(mood);

    console.log("Detected mood:", mood);
    console.log("Matching songs:", moodSongs);

    let newPlaylist = moodSongs;

    if (moodSongs.length === 0) {
      newPlaylist = allSongs;

      setMessage(
        `${mood} ke liye song nahi mila. Available songs use kar rahe hain.`
      );
    }

    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }

    setIsPlaying(false);
    setCurrentTime(0);
    setPlaylist(newPlaylist);
    setCurrentIndex(0);
    setAudioError("");

    const newSong = newPlaylist[0];

    if (newSong) {
      setMessage(
        `Mood: ${mood} → ${
          newSong.title || "Song"
        } selected. Play Song dabao.`
      );
    }
  };

  // =====================================================
  // ONE FRAME DETECTION
  // =====================================================

  const detectOneFrame = async () => {
    if (!videoRef.current) return null;

    const detection = await faceapi
      .detectSingleFace(
        videoRef.current,
        new faceapi.TinyFaceDetectorOptions({
          inputSize: 416,
          scoreThreshold: 0.3,
        })
      )
      .withFaceExpressions();

    return detection;
  };

  // =====================================================
  // MULTI FRAME DETECTION
  // =====================================================

  const detectMoodFromMultipleFrames = async () => {
    const expressionTotals = {
      neutral: 0,
      happy: 0,
      sad: 0,
      angry: 0,
      fearful: 0,
      disgusted: 0,
      surprised: 0,
    };

    let successfulDetections = 0;

    for (let i = 0; i < 5; i++) {
      const detection = await detectOneFrame();

      if (detection?.expressions) {
        successfulDetections++;

        Object.keys(expressionTotals).forEach(
          (expression) => {
            expressionTotals[expression] +=
              detection.expressions[expression] || 0;
          }
        );
      }

      await new Promise((resolve) =>
        setTimeout(resolve, 150)
      );
    }

    if (successfulDetections === 0) {
      return null;
    }

    Object.keys(expressionTotals).forEach(
      (expression) => {
        expressionTotals[expression] =
          expressionTotals[expression] /
          successfulDetections;
      }
    );

    console.log(
      "Average expressions:",
      expressionTotals
    );

    let bestExpression = "neutral";
    let highestScore =
      expressionTotals.neutral;

    Object.entries(expressionTotals).forEach(
      ([expression, score]) => {
        if (score > highestScore) {
          highestScore = score;
          bestExpression = expression;
        }
      }
    );

    const moodMap = {
      happy: "happy",
      sad: "sad",
      angry: "angry",
      fearful: "sad",
      disgusted: "angry",
      surprised: "surprised",
      neutral: "neutral",
    };

    return (
      moodMap[bestExpression] || "neutral"
    );
  };

  // =====================================================
  // DETECT MOOD
  // =====================================================

  const detectMood = async () => {
    if (detectingRef.current) return;

    if (!modelsLoaded) {
      setMessage(
        "Face models abhi load ho rahe hain..."
      );
      return;
    }

    if (!videoRef.current) {
      setMessage("Camera available nahi hai.");
      return;
    }

    try {
      detectingRef.current = true;
      setIsDetecting(true);

      setMessage(
        "🔎 AI aapka mood detect kar raha hai..."
      );

      setAudioError("");

      const finalMood =
        await detectMoodFromMultipleFrames();

      if (!finalMood) {
        setCurrentMood("No Face");

        setMessage(
          "Face detect nahi hua. Face ko camera ke center me rakho."
        );

        return;
      }

      console.log(
        "Final detected mood:",
        finalMood
      );

      setCurrentMood(finalMood);

      changeSongAccordingToMood(finalMood);
    } catch (error) {
      console.error(
        "Mood detection error:",
        error
      );

      setMessage(
        "Mood detect karte time error aa gaya."
      );
    } finally {
      detectingRef.current = false;
      setIsDetecting(false);
    }
  };

  // =====================================================
  // CURRENT SONG
  // =====================================================

  const currentSong =
    playlist[currentIndex];

  const currentAudioUrl =
    getAudioUrl(currentSong);

  const currentMoodInfo =
    getMoodInfo(currentMood);

  // =====================================================
  // PLAY
  // =====================================================

  const playSong = async () => {
    if (!currentSong) {
      setMessage("Pehle mood detect karo.");
      return;
    }

    if (!currentAudioUrl) {
      setAudioError(
        "Is song ka audio URL backend se nahi mila."
      );
      return;
    }

    try {
      setAudioError("");

      if (audioRef.current) {
        audioRef.current.src =
          currentAudioUrl;

        audioRef.current.load();

        audioRef.current.volume =
          volume;

        await audioRef.current.play();

        setIsPlaying(true);

        setMessage(
          `Playing: ${
            currentSong.title ||
            "Unknown Song"
          }`
        );
      }
    } catch (error) {
      console.error(
        "Play error:",
        error
      );

      setIsPlaying(false);

      setAudioError(
        "Song play nahi hua. Audio URL/file check karo."
      );
    }
  };

  // =====================================================
  // PAUSE
  // =====================================================

  const pauseSong = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      setIsPlaying(false);
    }
  };

  // =====================================================
  // NEXT
  // =====================================================

  const nextSong = async () => {
    if (playlist.length === 0) {
      setMessage("Playlist empty hai.");
      return;
    }

    const nextIndex =
      currentIndex + 1 < playlist.length
        ? currentIndex + 1
        : 0;

    const next =
      playlist[nextIndex];

    setCurrentIndex(nextIndex);
    setCurrentTime(0);
    setAudioError("");

    const nextUrl =
      getAudioUrl(next);

    if (!nextUrl || !audioRef.current) {
      setIsPlaying(false);
      return;
    }

    try {
      audioRef.current.pause();
      audioRef.current.src =
        nextUrl;
      audioRef.current.load();

      await audioRef.current.play();

      setIsPlaying(true);

      setMessage(
        `Playing: ${
          next.title ||
          "Unknown Song"
        }`
      );
    } catch (error) {
      console.error(
        "Next song error:",
        error
      );

      setIsPlaying(false);

      setMessage(
        `${
          next.title ||
          "Next song"
        } ready hai. Play Song dabao.`
      );
    }
  };

  // =====================================================
  // PREVIOUS
  // =====================================================

  const prevSong = async () => {
    if (playlist.length === 0) {
      setMessage("Playlist empty hai.");
      return;
    }

    const prevIndex =
      currentIndex - 1 >= 0
        ? currentIndex - 1
        : playlist.length - 1;

    const previous =
      playlist[prevIndex];

    setCurrentIndex(prevIndex);
    setCurrentTime(0);
    setAudioError("");

    const previousUrl =
      getAudioUrl(previous);

    if (
      !previousUrl ||
      !audioRef.current
    ) {
      setIsPlaying(false);
      return;
    }

    try {
      audioRef.current.pause();
      audioRef.current.src =
        previousUrl;
      audioRef.current.load();

      await audioRef.current.play();

      setIsPlaying(true);

      setMessage(
        `Playing: ${
          previous.title ||
          "Unknown Song"
        }`
      );
    } catch (error) {
      console.error(
        "Previous song error:",
        error
      );

      setIsPlaying(false);

      setMessage(
        `${
          previous.title ||
          "Song"
        } ready hai. Play Song dabao.`
      );
    }
  };

  // =====================================================
  // SELECT SONG
  // =====================================================

  const selectSong = (song) => {
    const index =
      playlist.findIndex(
        (item) =>
          item._id === song._id
      );

    if (index !== -1) {
      setCurrentIndex(index);
    } else {
      setPlaylist([song]);
      setCurrentIndex(0);
    }

    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }

    setIsPlaying(false);
    setCurrentTime(0);
    setAudioError("");

    setMessage(
      `${
        song.title || "Song"
      } selected. Play Song dabao.`
    );
  };

  // =====================================================
  // LIKE
  // =====================================================

  const toggleLike = (songId) => {
    setLikedSongs((prev) => {
      if (prev.includes(songId)) {
        return prev.filter(
          (id) => id !== songId
        );
      }

      return [...prev, songId];
    });
  };

  // =====================================================
  // AUDIO EVENTS
  // =====================================================

  const handleAudioLoaded = () => {
    if (audioRef.current) {
      setDuration(
        audioRef.current.duration || 0
      );
    }
  };

  const handleTimeUpdate = () => {
    if (audioRef.current) {
      setCurrentTime(
        audioRef.current.currentTime
      );
    }
  };

  const handleSeek = (event) => {
    const value =
      Number(event.target.value);

    setCurrentTime(value);

    if (audioRef.current) {
      audioRef.current.currentTime =
        value;
    }
  };

  const handleVolume = (event) => {
    const value =
      Number(event.target.value);

    setVolume(value);

    if (audioRef.current) {
      audioRef.current.volume =
        value;
    }
  };

  const handleAudioEnded = () => {
    nextSong();
  };

  const handleAudioPlay = () => {
    setIsPlaying(true);
  };

  const handleAudioPause = () => {
    setIsPlaying(false);
  };

  const handleAudioError = (event) => {
    console.error(
      "Audio error:",
      event
    );

    setIsPlaying(false);

    setAudioError(
      "Audio file load nahi ho rahi. Audio URL check karo."
    );
  };

  // =====================================================
  // FORMAT TIME
  // =====================================================

  const formatTime = (seconds) => {
    if (!Number.isFinite(seconds)) {
      return "0:00";
    }

    const minutes =
      Math.floor(seconds / 60);

    const remaining =
      Math.floor(seconds % 60);

    return `${minutes}:${String(
      remaining
    ).padStart(2, "0")}`;
  };

  // =====================================================
  // SEARCH
  // =====================================================

  const filteredSongs =
    songs.filter((song) => {
      const text =
        `${song.title || ""} ${
          song.artist || ""
        } ${
          song.mood || ""
        }`.toLowerCase();

      return text.includes(
        search.toLowerCase()
      );
    });

  // =====================================================
  // ARTWORK
  // =====================================================

  const getSongArtwork = (song) => {
    const mood = String(
      song?.mood || "neutral"
    )
      .trim()
      .toLowerCase();

    const artwork = {
      happy: {
        emoji: "😊",
        className: "art-happy",
        label: "Happy Vibes",
      },

      sad: {
        emoji: "😢",
        className: "art-sad",
        label: "Deep Feelings",
      },

      angry: {
        emoji: "😠",
        className: "art-angry",
        label: "Power Mode",
      },

      surprised: {
        emoji: "😮",
        className: "art-surprised",
        label: "Unexpected",
      },

      neutral: {
        emoji: "😐",
        className: "art-neutral",
        label: "Chill Mode",
      },
    };

    return (
      artwork[mood] || {
        emoji: "🎵",
        className: "art-neutral",
        label: "Music",
      }
    );
  };

  // =====================================================
  // UI
  // =====================================================

  return (
    <div className="app">

      <div className="player-layout">

        {/* SIDEBAR */}

        <aside className="sidebar">

          <div className="logo-section">

            <div className="logo-icon">
              🎧
            </div>

            <div className="logo-title">
              Moody Player
            </div>

          </div>

          <div className="nav-section">

            <p className="nav-title">
              Menu
            </p>

            {[
              ["🏠", "Home"],
              ["🔍", "Search"],
              ["✨", "Explore"],
            ].map(
              ([icon, name]) => (
                <button
                  key={name}
                  className={`nav-item ${
                    activeNav === name
                      ? "active"
                      : ""
                  }`}
                  onClick={() =>
                    setActiveNav(name)
                  }
                >
                  <span className="nav-icon">
                    {icon}
                  </span>

                  {name}
                </button>
              )
            )}

          </div>

          <div className="nav-section">

            <p className="nav-title">
              Your Library
            </p>

            <button
              className="nav-item"
            >
              <span className="nav-icon">
                ❤️
              </span>

              Liked Songs

              {likedSongs.length > 0 && (
                <span className="nav-count">
                  {likedSongs.length}
                </span>
              )}
            </button>

            <button
              className="nav-item"
              onClick={() =>
                setSearch("")
              }
            >
              <span className="nav-icon">
                🎵
              </span>

              All Songs

              <span className="nav-count">
                {songs.length}
              </span>
            </button>

            <button
              className="nav-item"
            >
              <span className="nav-icon">
                😊
              </span>

              Mood Playlist
            </button>

          </div>

          <div className="sidebar-bottom">

            <div className="ai-status">

              <span className="status-dot"></span>

              <div>

                <strong>
                  AI Mood Engine
                </strong>

                <span>
                  {modelsLoaded
                    ? "Ready"
                    : "Loading..."}
                </span>

              </div>

            </div>

          </div>

        </aside>

        {/* MAIN */}

        <main className="main-content">

          {/* TOP BAR */}

          <div className="top-bar">

            <div className="search-box">

              <span>
                🔍
              </span>

              <input
                type="text"
                placeholder="Search songs, artists or moods..."
                value={search}
                onChange={(e) =>
                  setSearch(
                    e.target.value
                  )
                }
              />

              {search && (
                <button
                  className="clear-search"
                  onClick={() =>
                    setSearch("")
                  }
                >
                  ×
                </button>
              )}

            </div>

            <button className="profile-button">
              👤
            </button>

          </div>

          {/* HERO */}

          <section className="hero">

            <div className="hero-glow"></div>

            <div className="hero-content">

              <div className="hero-small-title">
                AI MUSIC EXPERIENCE
              </div>

              <h1>
                Music for
                <br />
                your mood.
              </h1>

              <p>
                Let AI understand your expression
                and create your perfect playlist.
              </p>

              <div className="button-row">

                <button
                  className="primary-button hero-button"
                  onClick={detectMood}
                  disabled={
                    !modelsLoaded ||
                    loading ||
                    isDetecting
                  }
                >

                  {isDetecting ? (
                    <>
                      <span className="spinner"></span>
                      Detecting...
                    </>
                  ) : loading ? (
                    "Loading..."
                  ) : modelsLoaded ? (
                    "✨ Detect My Mood"
                  ) : (
                    "Loading AI..."
                  )}

                </button>

                {currentSong && (
                  <button
                    className="secondary-button"
                    onClick={
                      isPlaying
                        ? pauseSong
                        : playSong
                    }
                  >
                    {isPlaying
                      ? "⏸ Pause"
                      : "▶ Play Song"}
                  </button>
                )}

              </div>

            </div>

            <div className="hero-decoration">

              <div className="floating-disc">
                ♪
              </div>

              <div className="hero-mini-card">

                <span>
                  {currentMoodInfo.emoji}
                </span>

                <div>

                  <small>
                    DETECTED MOOD
                  </small>

                  <strong>
                    {currentMoodInfo.label}
                  </strong>

                </div>

              </div>

            </div>

          </section>

          {/* MOOD */}

          <section className="mood-card">

            <div className="mood-left">

              <div className="mood-icon-large">
                {currentMoodInfo.emoji}
              </div>

              <div>

                <div className="mood-label">
                  CURRENT MOOD
                </div>

                <div className="mood-value">
                  {currentMoodInfo.label}
                </div>

                <div className="mood-description">
                  {currentMoodInfo.description}
                </div>

              </div>

            </div>

            <button
              className="mood-detect-button"
              onClick={detectMood}
              disabled={
                !modelsLoaded ||
                loading ||
                isDetecting
              }
            >
              {isDetecting
                ? "Detecting..."
                : "Detect Mood"}
            </button>

            {message && (
              <div className="message">

                <span>
                  ●
                </span>

                {message}

              </div>
            )}

          </section>

          {/* CAMERA */}

          <section className="camera-section">

            <div className="section-header">

              <div>

                <h2>
                  🎥 Mood Detection
                </h2>

                <p>
                  Show your expression to the AI
                </p>

              </div>

              <div className="live-badge">

                <span></span>

                LIVE

              </div>

            </div>

            <div className="camera-container">

              <video
                ref={videoRef}
                autoPlay
                muted
                playsInline
              />

              <div className="camera-overlay">

                <div className="face-corner top-left"></div>

                <div className="face-corner top-right"></div>

                <div className="face-corner bottom-left"></div>

                <div className="face-corner bottom-right"></div>

                {isDetecting && (
                  <div className="scan-line"></div>
                )}

              </div>

              <div className="camera-label">
                AI CAMERA FACE DETECTION MADE BY AJAY SAHANI
              </div>

            </div>

            <div className="camera-status">
              💡 Face ko center me rakho •
              Good lighting rakho •
              Camera se 40–80 cm door raho
            </div>

          </section>

          {/* SONG HEADER */}

          <div className="section-header songs-header">

            <div>

              <h2>
                🎵{" "}
                {currentMood !== "Waiting..."
                  ? `${currentMoodInfo.label} Music`
                  : "Your Music"}
              </h2>

              <p>
                Music selected for your experience
              </p>

            </div>

            <span>
              {filteredSongs.length} songs
            </span>

          </div>

          {/* SONG GRID */}

          <div className="song-grid">

            {filteredSongs.map(
              (song) => {

                const songIndex =
                  playlist.findIndex(
                    (item) =>
                      item._id ===
                      song._id
                  );

                const isCurrent =
                  songIndex ===
                    currentIndex &&
                  playlist.length > 0;

                const isLiked =
                  likedSongs.includes(
                    song._id
                  );

                const artwork =
                  getSongArtwork(song);

                return (

                  <div
                    key={song._id}
                    className={`song-card ${
                      isCurrent
                        ? "active"
                        : ""
                    }`}
                    onClick={() =>
                      selectSong(song)
                    }
                  >

                    <div
                      className={`song-art ${artwork.className}`}
                    >

                      <div className="art-shine"></div>

                      <div className="art-orb art-orb-one"></div>

                      <div className="art-orb art-orb-two"></div>

                      <div className="art-content">

                        <span className="art-emoji">
                          {artwork.emoji}
                        </span>

                        <span className="art-label">
                          {artwork.label}
                        </span>

                      </div>

                      <button
                        className={`like-button ${
                          isLiked
                            ? "liked"
                            : ""
                        }`}
                        onClick={(event) => {
                          event.stopPropagation();

                          toggleLike(
                            song._id
                          );
                        }}
                      >
                        {isLiked
                          ? "♥"
                          : "♡"}
                      </button>

                      <button
                        className="card-play-button"
                        onClick={(event) => {
                          event.stopPropagation();

                          selectSong(song);
                        }}
                      >
                        ▶
                      </button>

                    </div>

                    <div className="song-card-info">

                      <div className="song-title">
                        {song.title ||
                          "Unknown Song"}
                      </div>

                      <div className="song-artist">
                        {song.artist ||
                          "Unknown Artist"}
                      </div>

                    </div>

                    <div className="song-meta">

                      <span className="mood-badge">
                        {artwork.emoji}{" "}
                        {song.mood ||
                          "neutral"}
                      </span>

                      {isCurrent && (
                        <span className="playing-indicator">

                          <i></i>
                          <i></i>
                          <i></i>

                        </span>
                      )}

                    </div>

                  </div>

                );
              }
            )}

          </div>

          {filteredSongs.length === 0 && (

            <div className="empty-state">

              <div>
                🎵
              </div>

              <h3>
                No songs found
              </h3>

              <p>
                Search change karo ya
                backend me songs add karo.
              </p>

            </div>

          )}

        </main>

        {/* RIGHT PANEL */}

        <aside className="right-panel">

          <div className="right-header">

            <h2>
              Now Playing
            </h2>

            <span>
              •••
            </span>

          </div>

          {currentSong ? (

            <div className="current-song-card">

              <div
                className={`current-art ${
                  getSongArtwork(
                    currentSong
                  ).className
                }`}
              >

                <div className="vinyl-glow"></div>

                <span>
                  {
                    getSongArtwork(
                      currentSong
                    ).emoji
                  }
                </span>

                <div className="vinyl-ring"></div>

              </div>

              <div className="current-song-info">

                <div>

                  <div className="current-song-title">
                    {currentSong.title ||
                      "Unknown Song"}
                  </div>

                  <div className="current-song-artist">
                    {currentSong.artist ||
                      "Unknown Artist"}
                  </div>

                </div>

                <button
                  className={`current-like ${
                    likedSongs.includes(
                      currentSong._id
                    )
                      ? "liked"
                      : ""
                  }`}
                  onClick={() =>
                    toggleLike(
                      currentSong._id
                    )
                  }
                >
                  {likedSongs.includes(
                    currentSong._id
                  )
                    ? "♥"
                    : "♡"}
                </button>

              </div>

              <div className="right-progress">

                <input
                  type="range"
                  min="0"
                  max={duration || 0}
                  value={currentTime}
                  onChange={handleSeek}
                  disabled={!duration}
                />

                <div className="time-row">

                  <span>
                    {formatTime(
                      currentTime
                    )}
                  </span>

                  <span>
                    {formatTime(
                      duration
                    )}
                  </span>

                </div>

              </div>

              <div className="right-controls">

                <button
                  onClick={prevSong}
                >
                  ⏮
                </button>

                <button
                  className="big-play"
                  onClick={
                    isPlaying
                      ? pauseSong
                      : playSong
                  }
                >
                  {isPlaying
                    ? "⏸"
                    : "▶"}
                </button>

                <button
                  onClick={nextSong}
                >
                  ⏭
                </button>

              </div>

            </div>

          ) : (

            <div className="current-song-card empty-player">

              <div className="current-art art-neutral">
                🎵
              </div>

              <div className="current-song-title">
                No Song Selected
              </div>

              <div className="current-song-artist">
                Detect your mood first
              </div>

            </div>

          )}

          {/* PLAYLIST */}

          <div className="playlist">

            <div className="playlist-header">

              <h3>
                Playlist
              </h3>

              <span>
                {playlist.length}
              </span>

            </div>

            {playlist.length === 0 ? (

              <div className="playlist-empty">

                <span>
                  ✨
                </span>

                <p>
                  Detect mood to create
                  your playlist.
                </p>

              </div>

            ) : (

              playlist.map(
                (song, index) => (

                  <div
                    key={
                      song._id ||
                      index
                    }
                    className={`playlist-item ${
                      index ===
                      currentIndex
                        ? "active"
                        : ""
                    }`}
                    onClick={() =>
                      selectSong(song)
                    }
                  >

                    <div className="playlist-art">

                      {
                        getSongArtwork(
                          song
                        ).emoji
                      }

                    </div>

                    <div className="playlist-info">

                      <strong>
                        {song.title ||
                          "Unknown Song"}
                      </strong>

                      <span>
                        {song.artist ||
                          "Unknown Artist"}
                      </span>

                    </div>

                    <span className="playlist-play">

                      {index ===
                          currentIndex &&
                      isPlaying
                        ? "♫"
                        : "•••"}

                    </span>

                  </div>

                )
              )

            )}

          </div>

        </aside>

      </div>

      {/* AUDIO */}

      <audio
        ref={audioRef}
        preload="metadata"
        onLoadedMetadata={
          handleAudioLoaded
        }
        onTimeUpdate={
          handleTimeUpdate
        }
        onEnded={
          handleAudioEnded
        }
        onPlay={
          handleAudioPlay
        }
        onPause={
          handleAudioPause
        }
        onError={
          handleAudioError
        }
      />

      {/* BOTTOM PLAYER */}

      <div className="bottom-player">

        <div className="bottom-song">

          <div
            className={`bottom-art ${
              currentSong
                ? getSongArtwork(
                    currentSong
                  ).className
                : "art-neutral"
            }`}
          >
            {currentSong
              ? getSongArtwork(
                  currentSong
                ).emoji
              : "🎵"}
          </div>

          <div className="bottom-song-info">

            <strong>
              {currentSong
                ? currentSong.title ||
                  "Unknown Song"
                : "No Song Selected"}
            </strong>

            <span>
              {currentSong
                ? currentSong.artist ||
                  "Unknown Artist"
                : "Detect your mood"}
            </span>

          </div>

          {currentSong && (
            <button
              className={`bottom-like ${
                likedSongs.includes(
                  currentSong._id
                )
                  ? "liked"
                  : ""
              }`}
              onClick={() =>
                toggleLike(
                  currentSong._id
                )
              }
            >
              {likedSongs.includes(
                currentSong._id
              )
                ? "♥"
                : "♡"}
            </button>
          )}

        </div>

        <div className="bottom-center">

          <div className="bottom-controls">

            <button
              onClick={prevSong}
              disabled={
                playlist.length === 0
              }
            >
              ⏮
            </button>

            <button
              className="bottom-play"
              onClick={
                isPlaying
                  ? pauseSong
                  : playSong
              }
              disabled={!currentSong}
            >
              {isPlaying
                ? "⏸"
                : "▶"}
            </button>

            <button
              onClick={nextSong}
              disabled={
                playlist.length === 0
              }
            >
              ⏭
            </button>

          </div>

          <div className="bottom-progress">

            <span>
              {formatTime(
                currentTime
              )}
            </span>

            <input
              type="range"
              min="0"
              max={duration || 0}
              value={currentTime}
              onChange={handleSeek}
              disabled={!duration}
            />

            <span>
              {formatTime(
                duration
              )}
            </span>

          </div>

        </div>

        <div className="bottom-volume">

          <span>
            🔊
          </span>

          <input
            type="range"
            min="0"
            max="1"
            step="0.01"
            value={volume}
            onChange={handleVolume}
          />

          <span className="track-count">
            {playlist.length
              ? `${currentIndex + 1}/${playlist.length}`
              : "0/0"}
          </span>

        </div>

      </div>

      {/* ERROR */}

      {audioError && (

        <div className="audio-error">

          ❌ {audioError}

          <button
            onClick={() =>
              setAudioError("")
            }
          >
            ×
          </button>

        </div>

      )}

    </div>
  );
}

export default App;