import React, { useEffect, useRef, useState } from "react";
import "./MoodSongs.css";

const API_URL =
  import.meta.env.VITE_API_URL || "https://moody-player-1-k6r3.onrender.com";

const MoodSongs = ({ mood }) => {
  const [songs, setSongs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [currentSong, setCurrentSong] = useState(null);

  const audioRef = useRef(null);

  /* =========================
     FETCH SONGS BY MOOD
  ========================= */
  useEffect(() => {
    const fetchSongs = async () => {
      try {
        setLoading(true);
        setError("");

        const cleanMood = mood?.toLowerCase()?.trim();

        let url = `${API_URL}/songs`;

        if (cleanMood) {
          url += `?mood=${encodeURIComponent(cleanMood)}`;
        }

        console.log("Fetching songs from:", url);

        const response = await fetch(url);

        if (!response.ok) {
          throw new Error(`Server error: ${response.status}`);
        }

        const data = await response.json();

        console.log("Songs API response:", data);

        setSongs(data.songs || []);
      } catch (err) {
        console.error("Fetch songs error:", err);
        setError("Songs load nahi ho pa rahe hain.");
        setSongs([]);
      } finally {
        setLoading(false);
      }
    };

    fetchSongs();
  }, [mood]);

  /* =========================
     PLAY SONG
  ========================= */
  const playSong = async (song) => {
    try {
      if (!song?.audio) {
        console.error("Audio URL missing:", song);
        return;
      }

      // Same song -> pause
      if (currentSong?._id === song._id && audioRef.current) {
        if (!audioRef.current.paused) {
          audioRef.current.pause();
          setCurrentSong(null);
          return;
        }
      }

      // Stop previous audio
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
      }

      const audio = new Audio(song.audio);

      audioRef.current = audio;

      audio.addEventListener("ended", () => {
        setCurrentSong(null);
      });

      audio.addEventListener("error", (event) => {
        console.error("Audio playback error:", event);
        setCurrentSong(null);
      });

      setCurrentSong(song);

      await audio.play();

      console.log("Playing:", song.title);
    } catch (err) {
      console.error("Play error:", err);

      setCurrentSong(null);

      alert(
        "Song play nahi ho raha. Please Play button dobara press karein."
      );
    }
  };

  return (
    <div className="mood-songs">
      <h2>Recommended Songs</h2>

      {/* Loading */}
      {loading && (
        <div className="song-status">
          Loading songs...
        </div>
      )}

      {/* Error */}
      {error && !loading && (
        <div className="song-status error">
          {error}
        </div>
      )}

      {/* No songs */}
      {!loading && !error && songs.length === 0 && (
        <div className="song-status">
          {mood
            ? `No songs found for "${mood}"`
            : "No songs available"}
        </div>
      )}

      {/* Songs */}
      {!loading &&
        songs.map((song) => {
          const isPlaying = currentSong?._id === song._id;

          return (
            <div
              key={song._id}
              className={`song-card ${
                isPlaying ? "playing" : ""
              }`}
            >
              <div className="title">
                <h3>{song.title}</h3>
                <p>{song.artist}</p>

                {song.mood && (
                  <small>
                    Mood: {song.mood}
                  </small>
                )}
              </div>

              <button
                type="button"
                className="play-pause-button"
                onClick={() => playSong(song)}
                aria-label={
                  isPlaying ? "Pause song" : "Play song"
                }
              >
                <i
                  className={
                    isPlaying
                      ? "ri-pause-circle-fill"
                      : "ri-play-circle-fill"
                  }
                ></i>
              </button>
            </div>
          );
        })}
    </div>
  );
};

export default MoodSongs;