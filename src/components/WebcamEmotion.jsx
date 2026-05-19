import React, { useEffect, useRef, useState } from "react";
import * as faceapi from "face-api.js";
import { useMood, MOODS } from "../hooks/useMood";
import { Camera, CameraOff, Loader2, ShieldCheck, AlertCircle } from "lucide-react";

export default function WebcamEmotion() {
  const { setMood, setIntensity } = useMood();
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [loading, setLoading] = useState(true);
  const [cameraActive, setCameraActive] = useState(false);
  const [error, setError] = useState(null);
  const [detectedEmotion, setDetectedEmotion] = useState("None");
  const [emotionScores, setEmotionScores] = useState({});
  const streamRef = useRef(null);
  const intervalRef = useRef(null);

  // Load face-api models
  useEffect(() => {
    async function loadModels() {
      try {
        setLoading(true);
        // Models are loaded from /public/models
        await faceapi.nets.tinyFaceDetector.loadFromUri("/models");
        await faceapi.nets.faceExpressionNet.loadFromUri("/models");
        setLoading(false);
      } catch (err) {
        console.error("Failed to load models:", err);
        setError("Could not load facial recognition models. Please check console.");
        setLoading(false);
      }
    }
    loadModels();

    return () => {
      stopCamera();
    };
  }, []);

  const startCamera = async () => {
    try {
      setError(null);
      const constraints = {
        video: {
          width: { ideal: 300 },
          height: { ideal: 225 },
          facingMode: "user",
        },
        audio: false,
      };

      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        streamRef.current = stream;
        setCameraActive(true);
        startDetection();
      }
    } catch (err) {
      console.error("Error accessing webcam:", err);
      setError("Webcam access denied. Please grant permissions.");
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    setCameraActive(false);
    setDetectedEmotion("None");
    setEmotionScores({});
    setMood(MOODS.NEUTRAL);
  };

  const startDetection = () => {
    if (intervalRef.current) clearInterval(intervalRef.current);

    intervalRef.current = setInterval(async () => {
      if (!videoRef.current || !cameraActive) return;

      try {
        const detections = await faceapi
          .detectSingleFace(
            videoRef.current,
            new faceapi.TinyFaceDetectorOptions()
          )
          .withFaceExpressions();

        if (detections && detections.expressions) {
          const expressions = detections.expressions;
          setEmotionScores(expressions);

          // Find dominant expression
          let maxEmotion = "neutral";
          let maxScore = 0;

          Object.entries(expressions).forEach(([emotion, score]) => {
            if (score > maxScore) {
              maxScore = score;
              maxEmotion = emotion;
            }
          });

          setDetectedEmotion(maxEmotion);
          setIntensity(maxScore);

          // Map face-api emotions to Moodrift custom states
          // face-api emotions: neutral, happy, sad, angry, fearful, disgusted, surprised
          switch (maxEmotion) {
            case "happy":
              setMood(MOODS.HAPPY);
              break;
            case "sad":
              setMood(MOODS.SAD);
              break;
            case "angry":
            case "disgusted":
              setMood(MOODS.ANGRY);
              break;
            case "surprised":
            case "fearful":
              setMood(MOODS.CONFUSED);
              break;
            case "neutral":
            default:
              // If expression is very low intensity neutral, can check if they're looking sleepy
              setMood(MOODS.NEUTRAL);
              break;
          }
        }
      } catch (err) {
        console.error("Detection error:", err);
      }
    }, 400); // Detect every 400ms for smooth transitions without heavy lagging
  };

  return (
    <div className="bg-white/10 backdrop-blur-md rounded-2xl p-4 shadow-xl border border-white/20 max-w-sm mx-auto transition-all duration-300">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-semibold flex items-center gap-2">
          <span className="relative flex h-2 w-2">
            <span className={`animate-ping absolute inline-flex h-full w-full rounded-full ${cameraActive ? 'bg-red-400' : 'bg-gray-400'} opacity-75`}></span>
            <span className={`relative inline-flex rounded-full h-2 w-2 ${cameraActive ? 'bg-red-500' : 'bg-gray-500'}`}></span>
          </span>
          Live Mood Feed
        </h3>
        <span className="text-[10px] text-emerald-400 font-medium flex items-center gap-1">
          <ShieldCheck size={12} /> Local Only
        </span>
      </div>

      <div className="relative rounded-xl overflow-hidden bg-black/40 aspect-[4/3] flex items-center justify-center border border-white/5">
        {cameraActive ? (
          <video
            ref={videoRef}
            autoPlay
            muted
            playsInline
            className="w-full h-full object-cover transform -scale-x-100"
          />
        ) : (
          <div className="text-center p-4">
            <CameraOff className="mx-auto mb-2 opacity-40" size={32} />
            <p className="text-xs opacity-60">Camera is offline</p>
          </div>
        )}

        {loading && (
          <div className="absolute inset-0 bg-black/60 flex flex-col items-center justify-center text-white">
            <Loader2 className="animate-spin mb-2" />
            <span className="text-xs">Loading Models...</span>
          </div>
        )}
      </div>

      {error && (
        <div className="mt-3 flex items-start gap-2 bg-red-500/10 border border-red-500/20 text-red-200 text-xs p-2 rounded-lg">
          <AlertCircle size={16} className="shrink-0 mt-0.5" />
          <p>{error}</p>
        </div>
      )}

      <div className="mt-4 flex flex-col gap-3">
        <button
          onClick={cameraActive ? stopCamera : startCamera}
          disabled={loading}
          className={`w-full py-2.5 px-4 rounded-xl flex items-center justify-center gap-2 text-sm font-semibold transition-all ${
            cameraActive
              ? "bg-red-500 hover:bg-red-600 text-white"
              : "bg-gradient-to-r from-emerald-500 to-teal-500 hover:opacity-90 text-white"
          }`}
        >
          {cameraActive ? (
            <>
              <CameraOff size={16} /> Stop Tracking
            </>
          ) : (
            <>
              <Camera size={16} /> Start Mood Sync
            </>
          )}
        </button>

        {cameraActive && detectedEmotion !== "None" && (
          <div className="bg-black/20 rounded-xl p-3 text-xs border border-white/5 space-y-1.5">
            <div className="flex justify-between">
              <span className="opacity-60">Dominant Facial Emotion:</span>
              <span className="font-semibold capitalize text-emerald-400">{detectedEmotion}</span>
            </div>
            
            {/* Quick visualization of scores */}
            <div className="space-y-1 pt-1 border-t border-white/5">
              {Object.entries(emotionScores)
                .filter(([_, score]) => score > 0.05)
                .map(([emotion, score]) => (
                  <div key={emotion} className="flex items-center justify-between text-[11px]">
                    <span className="capitalize opacity-80">{emotion}</span>
                    <div className="flex items-center gap-2 w-24">
                      <div className="h-1.5 w-full bg-white/10 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-emerald-500 transition-all duration-300"
                          style={{ width: `${score * 100}%` }}
                        ></div>
                      </div>
                      <span className="w-8 text-right font-mono">{(score * 100).toFixed(0)}%</span>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
