import React, { useEffect, useRef, useState } from "react";
import * as faceapi from "face-api.js";

export default function FaceDetector() {
  const videoRef = useRef(null);
  const [status, setStatus] = useState("Loading models...");

  // 1️⃣ Load models + start camera
  useEffect(() => {
    const init = async () => {
      try {
        const MODEL_URL = "/models";

        await faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL);
        await faceapi.nets.faceExpressionNet.loadFromUri(MODEL_URL);

        setStatus("Starting camera...");
        startCamera();
      } catch (err) {
        console.error(err);
        setStatus("Model load failed");
      }
    };

    init();
  }, []);

  // 2️⃣ Start camera
  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      videoRef.current.srcObject = stream;

      videoRef.current.onloadedmetadata = () => {
        videoRef.current.play();
        setStatus("Detecting...");
      };
    } catch (err) {
      console.error(err);
      setStatus("Camera blocked");
    }
  };

  // 3️⃣ Face detection loop
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const interval = setInterval(async () => {
      if (video.readyState !== 4) return;

      const detection = await faceapi
        .detectSingleFace(
          video,
          new faceapi.TinyFaceDetectorOptions()
        )
        .withFaceExpressions();

      if (!detection) {
        setStatus("No face");
        return;
      }

      const expressions = detection.expressions;
      const maxExpression = Object.keys(expressions).reduce((a, b) =>
        expressions[a] > expressions[b] ? a : b
      );

      setStatus(maxExpression.toUpperCase());
    }, 400);

    return () => clearInterval(interval);
  }, []);

  return (
    <div
      style={{
        background: "#111",
        color: "#fff",
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <h2>Face Expression Detection</h2>

      <video
        ref={videoRef}
        width="640"
        height="480"
        autoPlay
        muted
        style={{ border: "2px solid #444", borderRadius: "10px" }}
      />

      <h3>Expression: {status}</h3>
    </div>
  );
}
