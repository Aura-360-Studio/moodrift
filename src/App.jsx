import React, { useState, useEffect, useRef } from "react";
import { useMood, MOODS } from "./hooks/useMood";
import WebcamEmotion from "./components/WebcamEmotion";
import { motion, AnimatePresence } from "framer-motion";
import {
  Smile,
  Frown,
  Flame,
  HelpCircle,
  Moon,
  ToggleLeft,
  Info,
  RefreshCw,
  Plus,
  Trash2,
  Volume2,
  VolumeX,
} from "lucide-react";

export default function App() {
  const { mood, setMood, lockedMood, setLockedMood, intensity } = useMood();
  const [tasks, setTasks] = useState([
    { id: 1, text: "Finish design prototype", completed: false },
    { id: 2, text: "Refactor mood-state pipeline", completed: true },
    { id: 3, text: "Breathe deeply for 2 minutes", completed: false },
  ]);
  const [newTaskText, setNewTaskText] = useState("");
  const [angryButtonPos, setAngryButtonPos] = useState({ x: 0, y: 0 });
  const [muted, setMuted] = useState(true);
  const [loadingTask, setLoadingTask] = useState(false);
  const audioContextRef = useRef(null);

  // Play synthetic tone depending on mood
  const playTone = (frequency, duration, type = "sine") => {
    if (muted) return;
    try {
      if (!audioContextRef.current) {
        audioContextRef.current = new (window.AudioContext || window.webkitAudioContext)();
      }
      const ctx = audioContextRef.current;
      if (ctx.state === "suspended") {
        ctx.resume();
      }
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(frequency, ctx.currentTime);
      gain.gain.setValueAtTime(0.1, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start();
      osc.stop(ctx.currentTime + duration);
    } catch (e) {
      console.warn("Audio Context failed to initialize:", e);
    }
  };

  // Trigger feedback sound on interaction
  const triggerFeedback = () => {
    switch (mood) {
      case MOODS.HAPPY:
        playTone(600, 0.2, "triangle");
        setTimeout(() => playTone(800, 0.2, "triangle"), 80);
        break;
      case MOODS.SAD:
        playTone(220, 0.6, "sine");
        break;
      case MOODS.ANGRY:
        playTone(150, 0.1, "sawtooth");
        playTone(180, 0.1, "sawtooth");
        break;
      case MOODS.CONFUSED:
        playTone(Math.random() * 400 + 200, 0.3, "square");
        break;
      case MOODS.TIRED:
        // Slow lower pitch
        playTone(100, 1.0, "sine");
        break;
      default:
        playTone(440, 0.15, "sine");
    }
  };

  // Angry button dodges the mouse
  const handleAngryButtonHover = () => {
    if (mood !== MOODS.ANGRY) return;
    playTone(300, 0.05, "sawtooth");
    const container = document.getElementById("action-container");
    if (!container) return;
    const rect = container.getBoundingClientRect();
    const rangeX = rect.width - 150;
    const rangeY = rect.height - 50;
    setAngryButtonPos({
      x: Math.random() * rangeX - rangeX / 2,
      y: Math.random() * rangeY - rangeY / 2,
    });
  };

  // Reset angry button position when mood shifts
  useEffect(() => {
    setAngryButtonPos({ x: 0, y: 0 });
  }, [mood]);

  // Handle adding task with state-specific behavior
  const handleAddTask = (e) => {
    e.preventDefault();
    if (!newTaskText.trim()) return;

    if (mood === MOODS.TIRED) {
      setLoadingTask(true);
      setTimeout(() => {
        setTasks((prev) => [
          ...prev,
          { id: Date.now(), text: `${newTaskText} (done... eventually)`, completed: false },
        ]);
        setNewTaskText("");
        setLoadingTask(false);
        triggerFeedback();
      }, 1500); // Artificial lag for tired mode
    } else {
      let finalText = newTaskText;
      if (mood === MOODS.ANGRY) {
        finalText = `${newTaskText.toUpperCase()}!!! 😡`;
      } else if (mood === MOODS.HAPPY) {
        finalText = `${newTaskText} ✨💖`;
      } else if (mood === MOODS.CONFUSED) {
        finalText = newTaskText.split("").reverse().join("");
      }

      setTasks((prev) => [...prev, { id: Date.now(), text: finalText, completed: false }]);
      setNewTaskText("");
      triggerFeedback();
    }
  };

  const toggleTask = (id) => {
    setTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t))
    );
    triggerFeedback();
  };

  const deleteTask = (id) => {
    setTasks((prev) => prev.filter((t) => t.id !== id));
    triggerFeedback();
  };

  // Generate background elements based on mood
  const renderMoodEffects = () => {
    if (mood === MOODS.SAD) {
      // Rain drops
      return (
        <div className="absolute inset-0 pointer-events-none overflow-hidden z-0">
          {[...Array(40)].map((_, i) => (
            <motion.div
              key={i}
              initial={{ y: -50, x: Math.random() * window.innerWidth }}
              animate={{ y: window.innerHeight + 50 }}
              transition={{
                duration: Math.random() * 2 + 1.5,
                repeat: Infinity,
                ease: "linear",
                delay: Math.random() * 2,
              }}
              className="absolute w-[1px] h-6 bg-blue-400/20"
            />
          ))}
        </div>
      );
    }
    if (mood === MOODS.HAPPY) {
      // Floating particles
      return (
        <div className="absolute inset-0 pointer-events-none overflow-hidden z-0">
          {[...Array(20)].map((_, i) => (
            <motion.div
              key={i}
              initial={{ y: window.innerHeight + 50, x: Math.random() * window.innerWidth, scale: Math.random() * 0.5 + 0.5 }}
              animate={{ y: -50 }}
              transition={{
                duration: Math.random() * 5 + 5,
                repeat: Infinity,
                ease: "easeInOut",
                delay: Math.random() * 5,
              }}
              className="absolute text-xl opacity-30 select-none"
            >
              {["✨", "💖", "🌸", "⭐", "🎈"][Math.floor(Math.random() * 5)]}
            </motion.div>
          ))}
        </div>
      );
    }
    if (mood === MOODS.ANGRY) {
      // Glitchy red grid
      return (
        <div className="absolute inset-0 pointer-events-none overflow-hidden z-0 opacity-10 bg-[radial-gradient(#ff0000_1px,transparent_1px)] [background-size:16px_16px] animate-pulse-slow" />
      );
    }
    return null;
  };

  return (
    <div
      className={`min-h-screen relative flex flex-col font-sans transition-all duration-700 overflow-hidden mood-${mood} ${
        mood === MOODS.TIRED ? "dark bg-black text-gray-400" : "bg-slate-900 text-white"
      }`}
    >
      {/* Background mood transformation layer */}
      <div className="absolute inset-0 z-0 bg-gradient-to-tr from-slate-950 via-slate-900 to-slate-950 transition-colors duration-1000" />
      {renderMoodEffects()}

      {/* Header Bar */}
      <header className="relative z-10 border-b border-white/10 backdrop-blur-md bg-black/10 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <motion.div
            animate={{ rotate: mood === MOODS.CONFUSED ? [0, 10, -10, 0] : 0 }}
            transition={{ repeat: Infinity, duration: 2 }}
            className="h-10 w-10 rounded-xl bg-gradient-to-tr from-indigo-500 to-pink-500 flex items-center justify-center shadow-lg"
          >
            <span className="text-xl font-bold">M</span>
          </motion.div>
          <div>
            <h1 className="text-lg font-bold tracking-tight">Moodrift</h1>
            <p className="text-[10px] opacity-60">Aura Labs Sentient UI Experiment</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setMuted(!muted)}
            className="p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 transition"
          >
            {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
          </button>
        </div>
      </header>

      {/* Main Grid Layout */}
      <main className="relative z-10 flex-1 grid grid-cols-1 lg:grid-cols-3 gap-6 p-6 max-w-7xl mx-auto w-full">
        {/* Left Column - Control Hub & Webcam Tracker */}
        <div className="space-y-6">
          {/* Webcam Widget */}
          <WebcamEmotion />

          {/* Manual Controller (For Testing / Performance Art Control) */}
          <div className="bg-white/5 backdrop-blur-md rounded-2xl p-5 border border-white/10 space-y-4">
            <div>
              <h3 className="text-sm font-semibold flex items-center gap-2">
                <Info size={16} className="text-indigo-400" />
                Mood Simulation Panel
              </h3>
              <p className="text-[11px] opacity-60 mt-1">
                Don't have a camera? Lock a specific emotional state to test the overreactive UI details immediately.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {Object.values(MOODS).map((m) => (
                <button
                  key={m}
                  onClick={() => {
                    setLockedMood(lockedMood === m ? null : m);
                    triggerFeedback();
                  }}
                  className={`py-2 px-1 rounded-xl text-[10px] font-semibold flex flex-col items-center justify-center gap-1 transition-all border ${
                    (lockedMood || mood) === m
                      ? "bg-indigo-600/30 border-indigo-500 text-indigo-200"
                      : "bg-white/5 border-white/5 hover:bg-white/10 text-white/80"
                  }`}
                >
                  {m === MOODS.HAPPY && <Smile size={16} className="text-yellow-400" />}
                  {m === MOODS.SAD && <Frown size={16} className="text-blue-400" />}
                  {m === MOODS.ANGRY && <Flame size={16} className="text-red-400" />}
                  {m === MOODS.CONFUSED && <HelpCircle size={16} className="text-purple-400" />}
                  {m === MOODS.TIRED && <Moon size={16} className="text-amber-300" />}
                  {m === MOODS.NEUTRAL && <ToggleLeft size={16} className="text-gray-400" />}
                  <span className="capitalize">{m}</span>
                </button>
              ))}
            </div>

            {lockedMood && (
              <button
                onClick={() => {
                  setLockedMood(null);
                  triggerFeedback();
                }}
                className="w-full py-1.5 px-3 rounded-lg border border-white/10 text-xs hover:bg-white/5 transition flex items-center justify-center gap-1"
              >
                <RefreshCw size={12} /> Release Lock (Return to Auto)
              </button>
            )}
          </div>
        </div>

        {/* Center/Right Column - Interactive Widgets */}
        <div className="lg:col-span-2 flex flex-col gap-6" id="action-container">
          {/* Main Welcome Hero */}
          <motion.div
            layout
            className="bg-white/5 backdrop-blur-md rounded-3xl p-6 border border-white/10 relative overflow-hidden"
          >
            <AnimatePresence mode="wait">
              <motion.div
                key={mood}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.3 }}
                className="space-y-2"
              >
                {mood === MOODS.HAPPY && (
                  <>
                    <h2 className="text-3xl font-extrabold bg-gradient-to-r from-yellow-300 to-amber-500 bg-clip-text text-transparent">
                      You Look Positively Radiant! ✨
                    </h2>
                    <p className="text-sm opacity-80">
                      We've unlocked premium extra-bouncy interactive particles. Tap and spin everything!
                    </p>
                  </>
                )}
                {mood === MOODS.SAD && (
                  <>
                    <h2 className="text-3xl font-extrabold text-blue-300">
                      Taking it slow today... 😔
                    </h2>
                    <p className="text-sm opacity-80">
                      And that's perfectly okay. We've dimmed the lights, softened the blurs, and put on some gentle rain sounds.
                    </p>
                  </>
                )}
                {mood === MOODS.ANGRY && (
                  <>
                    <h2 className="text-3xl font-extrabold text-red-500 animate-pulse">
                      WARNING: HIGH TEMPER DETECTED ⚠️
                    </h2>
                    <p className="text-sm opacity-80">
                      Please step away from the keyboard or take a slow, deep breath. The core interface is highly unstable.
                    </p>
                  </>
                )}
                {mood === MOODS.CONFUSED && (
                  <>
                    <h2 className="text-3xl font-extrabold text-purple-400 rotate-1">
                      ¿gnilfeeF tahW ,kO ?!?
                    </h2>
                    <p className="text-sm opacity-80">
                      The layout engine had an existential crisis and completely lost orientation. Good luck exploring.
                    </p>
                  </>
                )}
                {mood === MOODS.TIRED && (
                  <>
                    <h2 className="text-3xl font-extrabold text-amber-200 opacity-60">
                      So... sleepy... 😴
                    </h2>
                    <p className="text-sm opacity-80">
                      Energy levels are low. Submitting inputs might require a quick yawn or extra patience. Let's do it slowly.
                    </p>
                  </>
                )}
                {mood === MOODS.NEUTRAL && (
                  <>
                    <h2 className="text-3xl font-extrabold">
                      Welcome to Moodrift.
                    </h2>
                    <p className="text-sm opacity-80">
                      Activate the Live Mood Feed to begin. The layout, typography, colors, and behaviors will shift in real time based on your emotions.
                    </p>
                  </>
                )}
              </motion.div>
            </AnimatePresence>
          </motion.div>

          {/* Interactive Emotional To-Do Widget */}
          <div className="bg-white/5 backdrop-blur-md rounded-3xl p-6 border border-white/10 flex-1 flex flex-col gap-4 relative">
            <div className="flex items-center justify-between">
              <h3 className="font-bold flex items-center gap-2">
                <span>📋</span> Emotional To-Do List
              </h3>
              <span className="text-[10px] bg-white/10 px-2 py-1 rounded-full uppercase font-mono tracking-widest">
                Intensity: {Math.round(intensity * 100)}%
              </span>
            </div>

            {/* Input Form */}
            <form onSubmit={handleAddTask} className="flex gap-2 relative z-10">
              <input
                type="text"
                value={newTaskText}
                onChange={(e) => setNewTaskText(e.target.value)}
                placeholder={
                  mood === MOODS.ANGRY
                    ? "WHAT DO YOU WANT NOW?!"
                    : mood === MOODS.TIRED
                    ? "i'm tired, what was it again..."
                    : "Add something to do..."
                }
                className={`flex-1 bg-black/40 border border-white/10 rounded-2xl px-4 py-3 text-sm focus:outline-none focus:border-indigo-500 transition-all ${
                  mood === MOODS.CONFUSED ? "skew-y-1" : ""
                }`}
              />

              {/* Dynamic Dodging Button or Loading Button */}
              <motion.div
                animate={mood === MOODS.ANGRY ? { x: angryButtonPos.x, y: angryButtonPos.y } : { x: 0, y: 0 }}
                transition={{ type: "spring", stiffness: 300, damping: 15 }}
                className="shrink-0"
              >
                <button
                  type="submit"
                  onMouseEnter={handleAngryButtonHover}
                  disabled={loadingTask}
                  className="bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-700 text-white rounded-2xl px-5 py-3 text-sm font-semibold flex items-center gap-1.5 transition active:scale-95"
                >
                  {loadingTask ? (
                    <span className="animate-spin text-xs">zZZ...</span>
                  ) : (
                    <>
                      <Plus size={16} />
                      {mood === MOODS.ANGRY ? "URGENT ADD" : mood === MOODS.TIRED ? "yawns... add" : "Add Task"}
                    </>
                  )}
                </button>
              </motion.div>
            </form>

            {/* List */}
            <div className="flex-1 overflow-y-auto space-y-2 max-h-[300px] pr-2">
              <AnimatePresence>
                {tasks.map((task) => {
                  // Shuffled texts for Confused Mode
                  const displayText =
                    mood === MOODS.CONFUSED
                      ? task.text.split("").sort(() => Math.random() - 0.5).join("")
                      : task.text;

                  return (
                    <motion.div
                      key={task.id}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 10 }}
                      layout
                      className={`flex items-center justify-between p-3.5 rounded-2xl border transition-all ${
                        task.completed
                          ? "bg-emerald-950/20 border-emerald-900/30 text-emerald-300"
                          : "bg-white/5 border-white/10 hover:bg-white/10"
                      } ${mood === MOODS.ANGRY ? "animate-shake border-red-500/30" : ""} ${
                        mood === MOODS.CONFUSED ? "rotate-1 skew-x-1" : ""
                      }`}
                    >
                      <button
                        onClick={() => toggleTask(task.id)}
                        className="flex items-center gap-3 text-left flex-1"
                      >
                        <div
                          className={`w-5 h-5 rounded-lg border-2 flex items-center justify-center transition-all ${
                            task.completed
                              ? "bg-emerald-500 border-emerald-500"
                              : "border-white/30"
                          }`}
                        >
                          {task.completed && (
                            <svg
                              xmlns="http://www.w3.org/2000/svg"
                              fill="none"
                              viewBox="0 0 24 24"
                              strokeWidth={3}
                              stroke="currentColor"
                              className="w-3.5 h-3.5 text-slate-900"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                d="M4.5 12.75l6 6 9-13.5"
                              />
                            </svg>
                          )}
                        </div>
                        <span className={`text-sm ${task.completed ? "line-through opacity-50" : ""}`}>
                          {displayText}
                        </span>
                      </button>

                      <button
                        onClick={() => deleteTask(task.id)}
                        className="p-1.5 text-white/40 hover:text-red-400 rounded-lg hover:bg-white/5 transition"
                      >
                        <Trash2 size={16} />
                      </button>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </main>

      {/* Decorative Branding Footer */}
      <footer className="relative z-10 py-6 text-center text-xs opacity-40 border-t border-white/5">
        <p>© 2026 Aura Labs. Made for futuristic HCI performance art.</p>
        <p className="text-[10px] mt-1">Your facial expressions stay entirely local inside this tab.</p>
      </footer>
    </div>
  );
}
