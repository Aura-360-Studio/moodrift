import React, { createContext, useContext, useState, useEffect } from "react";

const MoodContext = createContext(null);

export const MOODS = {
  NEUTRAL: "neutral",
  HAPPY: "happy",
  SAD: "sad",
  ANGRY: "angry",
  CONFUSED: "confused",
  TIRED: "tired",
};

export const MoodProvider = ({ children }) => {
  const [mood, setMood] = useState(MOODS.NEUTRAL);
  const [intensity, setIntensity] = useState(0.5); // 0 to 1
  const [lockedMood, setLockedMood] = useState(null); // Manual override for testing
  const [history, setHistory] = useState([]);

  // Log mood changes for chaotic behavior tracking
  useEffect(() => {
    const currentActiveMood = lockedMood || mood;
    setHistory((prev) => [...prev.slice(-9), currentActiveMood]);
  }, [mood, lockedMood]);

  const activeMood = lockedMood || mood;

  return (
    <MoodContext.Provider
      value={{
        mood: activeMood,
        rawMood: mood,
        setMood,
        intensity,
        setIntensity,
        lockedMood,
        setLockedMood,
        history,
      }}
    >
      {children}
    </MoodContext.Provider>
  );
};

export const useMood = () => {
  const context = useContext(MoodContext);
  if (!context) {
    throw new Error("useMood must be used within a MoodProvider");
  }
  return context;
};
