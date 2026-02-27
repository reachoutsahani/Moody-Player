import React, { useState } from "react";
import "./MoodSongs.css";

const MoodSongs = () => {
  const [songs, setSongs] = useState([
    {
      title: "Test_title_1",
      artist: "Test_artist_1",
      url: "test_url"
    },
    {
      title: "Test_title_2",
      artist: "Test_artist_2",
      url: "test_url"
    },
    {
      title: "Test_title_3",
      artist: "Test_artist_3",
      url: "test_url"
    },
  ]);

  return (
    <div className="mood-songs">
      <h2>Recommended Songs</h2>

      {songs.map((song, index) => (
        <div key={index} className="song-card">
          <div className="title">
            <h3>{song.title}</h3>
            <p>{song.artist}</p>
          </div>

          <div className="play-pause-button">
            <i className="ri-pause-line"></i>
            <i className="ri-play-circle-fill"></i>
          </div>
        </div>
      ))}
    </div>
  );
};

export default MoodSongs;