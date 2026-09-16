import React, { useEffect, useRef, useState } from "react";
import * as faceapi from "face-api.js";
import "./Facialexpression.css";

const FacialExpress = () => {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);

  const [emotion, setEmotion] = useState("Loading...");
  const [modelsLoaded, setModelsLoaded] = useState(false);
  const [videoReady, setVideoReady] = useState(false);

  const MODEL_URL = "/models";

  useEffect(() => {
    const loadEverything = async () => {
      try {
        // Load models
        await faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL);
        await faceapi.nets.faceExpressionNet.loadFromUri(MODEL_URL);

        setModelsLoaded(true);

        // Start camera
        const stream = await navigator.mediaDevices.getUserMedia({
          video: true,
        });

        videoRef.current.srcObject = stream;
      } catch (err) {
        console.error(err);
        setEmotion("Camera Error");
      }
    };

    loadEverything();
  }, []);

  const handleVideoLoaded = () => {
    setVideoReady(true);
    setEmotion("Click Detect Mood");
  };

  const detectMood = async () => {
    if (!modelsLoaded || !videoReady) {
      setEmotion("Camera not ready");
      return;
    }

    const video = videoRef.current;
    const canvas = canvasRef.current;

    const displaySize = {
      width: video.videoWidth,
      height: video.videoHeight,
    };

    canvas.width = displaySize.width;
    canvas.height = displaySize.height;

    faceapi.matchDimensions(canvas, displaySize);

    const detections = await faceapi
      .detectAllFaces(
        video,
        new faceapi.TinyFaceDetectorOptions({
          inputSize: 416,
          scoreThreshold: 0.5,
        })
      )
      .withFaceExpressions();

    const resized = faceapi.resizeResults(detections, displaySize);

    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    faceapi.draw.drawDetections(canvas, resized);

    if (detections.length > 0) {
      const expressions = detections[0].expressions;

      const dominant = Object.keys(expressions).reduce((a, b) =>
        expressions[a] > expressions[b] ? a : b
      );

      setEmotion(dominant);
    } else {
      setEmotion("No face detected");
    }
  };

  return (
    <div style={{ textAlign: "center", paddingTop: "20px" }}>
      <h2>Moody Player 🎧</h2>

      <div style={{ position: "relative", display: "inline-block" }}>
        <video
          ref={videoRef}
          autoPlay
          muted
          onLoadedMetadata={handleVideoLoaded}
          style={{ width: "600px", borderRadius: "10px" }}
        />

        <canvas
          ref={canvasRef}
          style={{
            position: "absolute",
            top: 0,
            left: 0,
          }}
        />
      </div>

      <br /><br />

      <button
        onClick={detectMood}
        style={{
          padding: "10px 20px",
          fontSize: "16px",
          cursor: "pointer",
        }}
      >
        Detect Mood
      </button>

      <h3 style={{ marginTop: "20px" }}>
        Emotion: {emotion}
      </h3>
    </div>
  );
};

export default FacialExpress;