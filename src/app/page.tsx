"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { supabase } from "@/lib/supabase";

type Goal = "fatLoss" | "muscle";
type Frequency = 2 | 3;

const CHANNEL_NAME = "@your.tiktok";
const TRAINER_PLATFORM_URL = "#";

type PetType = "cat" | "dog" | "husky" | "lion" | "panda" | "rabbit" | "red";

const PET_TYPES: { id: PetType; label: string }[] = [
  { id: "cat", label: "Shadow Cat" },
  { id: "dog", label: "Iron Dog" },
  { id: "husky", label: "Frost Husky" },
  { id: "lion", label: "Alpha Lion" },
  { id: "panda", label: "Zen Panda" },
  { id: "rabbit", label: "Turbo Rabbit" },
  { id: "red", label: "Ember Red Panda" },
];

type AuraColor = "green" | "pink" | "blue";

const AURAS: { id: AuraColor; label: string; hex: string }[] = [
  { id: "green", label: "Neon Green", hex: "#a3e635" },
  { id: "pink", label: "Cyber Pink", hex: "#ec4899" },
  { id: "blue", label: "Electric Blue", hex: "#38bdf8" },
];

type PetMood = "hungry" | "growing" | "full";

const PET_STATUS: Record<PetMood, { emoji: string; text: string; hint: string }> = {
  hungry: {
    emoji: "🥺🍖",
    text: "Hungry & Weak",
    hint: "Your pet needs fuel! Do your workouts to feed it.",
  },
  growing: {
    emoji: "⚡💪",
    text: "Getting Stronger",
    hint: "Your pet is energized as you tick off exercises.",
  },
  full: {
    emoji: "🎉🐱💖",
    text: "Fully Fed & Alive!",
    hint: "Your pet survived the day and is super happy!",
  },
};

function getPetMood(completionPct: number): PetMood {
  if (completionPct >= 100) return "full";
  if (completionPct > 0) return "growing";
  return "hungry";
}

const XP_PER_LEVEL = 100;
const XP_PER_DAY_COMPLETION = 100;
const STR_PER_EXERCISE = 15;

type PetStats = {
  totalXp: number;
  currentLevel: number;
  streakDays: number;
  lastCompletedDate: string | null;
  createdAt: string | null;
  // Total Pet Power — permanent, never resets across days/weeks.
  totalStr: number;
};

const DEFAULT_PET_STATS: PetStats = {
  totalXp: 0,
  currentLevel: 1,
  streakDays: 0,
  lastCompletedDate: null,
  createdAt: null,
  totalStr: 0,
};

function todayDateStr(): string {
  return new Date().toISOString().slice(0, 10);
}

function yesterdayDateStr(): string {
  return new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

function weeksSince(dateStr: string | null): number {
  if (!dateStr) return 1;
  const days = Math.floor((Date.now() - new Date(dateStr).getTime()) / (24 * 60 * 60 * 1000));
  return Math.max(1, Math.floor(days / 7) + 1);
}

// Evolution state for the pet's PNG artwork — separate from PetMood (the
// hungry/growing/full status banner text), which stays unchanged.
type PetEvolutionState = "tired" | "normal" | "buff";

const BUFF_STREAK_THRESHOLD = 10;

function getPetEvolutionState(completionPct: number, streakDays: number): PetEvolutionState {
  if (completionPct <= 0) return "tired";
  return streakDays >= BUFF_STREAK_THRESHOLD ? "buff" : "normal";
}

const EVOLUTION_ANIMATION: Record<PetEvolutionState, string> = {
  tired: "petShiver 3.2s ease-in-out infinite",
  normal: "petBob 1.3s ease-in-out infinite",
  buff: "petBounceSpin 1.1s ease-in-out infinite",
};

function petImageSrc(petType: PetType, state: PetEvolutionState): string {
  return `/pets/${petType}-${state}.png`;
}

function PetAvatar({
  petType,
  state,
  size = 96,
  className = "",
}: {
  petType: PetType;
  state: PetEvolutionState;
  size?: number;
  className?: string;
}) {
  return (
    <Image
      src={petImageSrc(petType, state)}
      alt={`${petType} pet (${state})`}
      width={size}
      height={size}
      unoptimized
      className={`object-contain ${className}`}
      style={{
        animation: EVOLUTION_ANIMATION[state],
        transformOrigin: "50% 85%",
      }}
    />
  );
}

type Exercise = {
  name: string;
  sets: number;
  reps: number;
  // Plug a looping exercise GIF / icon / video-thumb URL here later.
  image?: string;
};

const ex = (name: string, sets: number, reps: number, image?: string): Exercise => ({
  name,
  sets,
  reps,
  image,
});

const WORKOUTS: Record<Goal, Record<Frequency, Exercise[][]>> = {
  fatLoss: {
    2: [
      [
        ex("Jump Rope Intervals", 4, 30),
        ex("Goblet Squats", 3, 15),
        ex("Kettlebell Swings", 3, 20),
        ex("Mountain Climbers", 3, 20),
        ex("Plank Hold", 3, 45),
      ],
      [
        ex("Burpees", 4, 12),
        ex("Walking Lunges", 3, 16),
        ex("Battle Ropes", 4, 30),
        ex("Box Step-Ups", 3, 14),
        ex("Bicycle Crunches", 3, 20),
      ],
    ],
    3: [
      [
        ex("Jump Rope Intervals", 4, 30),
        ex("Goblet Squats", 3, 15),
        ex("Kettlebell Swings", 3, 20),
        ex("Mountain Climbers", 3, 20),
      ],
      [
        ex("Burpees", 4, 12),
        ex("Walking Lunges", 3, 16),
        ex("Battle Ropes", 4, 30),
        ex("Box Step-Ups", 3, 14),
      ],
      [
        ex("Rowing Sprints", 5, 250),
        ex("Jump Squats", 3, 15),
        ex("Push-Up to Plank", 3, 12),
        ex("Russian Twists", 3, 20),
      ],
    ],
  },
  muscle: {
    2: [
      [
        ex("Squats", 4, 8),
        ex("Bench Press", 4, 8),
        ex("Bent-Over Rows", 4, 10),
        ex("Overhead Press", 3, 10),
        ex("Romanian Deadlifts", 3, 10),
      ],
      [
        ex("Deadlifts", 4, 6),
        ex("Pull-Ups", 4, 8),
        ex("Incline Dumbbell Press", 3, 10),
        ex("Barbell Lunges", 3, 12),
        ex("Hanging Leg Raises", 3, 15),
      ],
    ],
    3: [
      [
        ex("Squats", 4, 8),
        ex("Bench Press", 4, 8),
        ex("Bent-Over Rows", 4, 10),
        ex("Overhead Press", 3, 10),
      ],
      [
        ex("Deadlifts", 4, 6),
        ex("Pull-Ups", 4, 8),
        ex("Incline Dumbbell Press", 3, 10),
        ex("Barbell Lunges", 3, 12),
      ],
      [
        ex("Front Squats", 4, 8),
        ex("Dips", 4, 10),
        ex("T-Bar Rows", 3, 10),
        ex("Walking Lunges", 3, 12),
        ex("Hanging Leg Raises", 3, 15),
      ],
    ],
  },
};

type Gender = "male" | "female";

type ExerciseCategory = "squat" | "deadlift" | "dumbbell";

function getExerciseCategory(name: string): ExerciseCategory | null {
  const lower = name.toLowerCase();
  if (lower.includes("squat")) return "squat";
  if (lower.includes("deadlift")) return "deadlift";
  if (lower.includes("press") || lower.includes("row")) return "dumbbell";
  return null;
}

const TARGET_WEIGHT_PERCENT: Record<ExerciseCategory, Record<Gender, number>> = {
  squat: { male: 0.4, female: 0.25 },
  deadlift: { male: 0.5, female: 0.35 },
  dumbbell: { male: 0.1, female: 0.05 },
};

// Rounds to the nearest 2.5kg so it lines up with standard gym plates.
function roundToNearestPlate(value: number): number {
  return Math.round(value / 2.5) * 2.5;
}

function getTargetWeightKg(
  exerciseName: string,
  bodyWeightKg: number | null,
  gender: Gender | null
): number | null {
  if (!bodyWeightKg || !gender) return null;
  const category = getExerciseCategory(exerciseName);
  if (!category) return null;
  const percent = TARGET_WEIGHT_PERCENT[category][gender];
  return roundToNearestPlate(bodyWeightKg * percent);
}

function ExerciseThumb({
  image,
  alt,
  faded,
}: {
  image?: string;
  alt: string;
  faded: boolean;
}) {
  return (
    <div
      className={`relative size-15 sm:size-16 shrink-0 overflow-hidden rounded-xl border border-zinc-800 bg-zinc-800 transition-opacity duration-300 ${
        faded ? "opacity-40" : "opacity-100"
      }`}
    >
      {image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={image} alt={alt} className="size-full object-cover" />
      ) : (
        <div className="size-full animate-pulse bg-gradient-to-br from-zinc-700 via-zinc-800 to-zinc-700 flex items-center justify-center">
          <svg
            viewBox="0 0 24 24"
            className="size-6 text-zinc-500"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.5}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M6.5 6.5h11a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2h-11a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2Z" />
            <circle cx="9.5" cy="10.5" r="1.25" />
            <path d="m4.5 16.5 4-3.5 3 2.5 3.5-3.5 5.5 4.5" />
          </svg>
        </div>
      )}
    </div>
  );
}

type SubscribeStatus = "idle" | "submitting" | "success" | "error";

function NewsletterCard() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<SubscribeStatus>("idle");
  const [errorMessage, setErrorMessage] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (status === "submitting") return;

    setStatus("submitting");
    setErrorMessage("");

    const { data: sessionData } = await supabase.auth.getSession();
    const userId = sessionData.session?.user.id ?? null;

    const { error } = await supabase
      .from("subscribers")
      .insert({ email: email.trim(), user_id: userId });

    if (error) {
      setStatus("error");
      setErrorMessage(
        error.code === "23505"
          ? "That email is already on the list!"
          : "Something went wrong. Please try again."
      );
      return;
    }

    setStatus("success");
  };

  if (status === "success") {
    return (
      <section className="rounded-2xl border border-lime-400/30 bg-gradient-to-b from-lime-400/10 to-zinc-900/60 p-6 text-center">
        <div className="mx-auto mb-3 flex size-12 items-center justify-center rounded-full bg-lime-400/15 text-2xl">
          ✓
        </div>
        <p className="text-base font-bold text-lime-400">
          Thank you! Check your inbox soon ✓
        </p>
      </section>
    );
  }

  return (
    <section className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6">
      <h2 className="text-lg font-extrabold tracking-tight">
        Join the VIP Fitness Newsletter <span className="text-lime-400">⚡</span>
      </h2>
      <p className="mt-1.5 text-sm text-zinc-400">
        Get exclusive fat loss blueprints, muscle-building hacks, and free meal
        plans delivered straight to your inbox.
      </p>

      <form onSubmit={handleSubmit} className="mt-4 flex flex-col sm:flex-row gap-3">
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Enter your email address"
          className="flex-1 rounded-full border border-zinc-700 bg-zinc-950 px-5 py-3 text-sm text-zinc-100 placeholder:text-zinc-500 outline-none focus:border-lime-400 transition-colors"
        />
        <button
          type="submit"
          disabled={status === "submitting"}
          className="flex items-center justify-center gap-2 rounded-full bg-lime-400 px-6 py-3 text-sm font-bold text-zinc-950 shadow-[0_0_20px_-4px_rgba(163,230,53,0.8)] hover:bg-lime-300 transition-colors disabled:opacity-70 disabled:cursor-not-allowed"
        >
          {status === "submitting" && (
            <svg
              className="size-4 animate-spin"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={3}
            >
              <circle className="opacity-25" cx="12" cy="12" r="9" />
              <path className="opacity-90" d="M21 12a9 9 0 0 0-9-9" strokeLinecap="round" />
            </svg>
          )}
          {status === "submitting" ? "Subscribing…" : "Subscribe"}
        </button>
      </form>

      {status === "error" && (
        <p className="mt-2 text-xs text-red-400">{errorMessage}</p>
      )}
    </section>
  );
}

type SyncStatus = "loading" | "synced" | "saving" | "error";

export default function Home() {
  const [goal, setGoal] = useState<Goal>("fatLoss");
  const [frequency, setFrequency] = useState<Frequency>(3);
  const [activeDay, setActiveDay] = useState(0);
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [currentWeek, setCurrentWeek] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>("loading");
  const [petType, setPetType] = useState<PetType>("cat");
  const [auraColor, setAuraColor] = useState<AuraColor>("green");
  const [petStats, setPetStats] = useState<PetStats>(DEFAULT_PET_STATS);
  const [dataLoaded, setDataLoaded] = useState(false);
  const [gender, setGender] = useState<Gender | null>(null);
  const [weightInput, setWeightInput] = useState("");
  const [heightInput, setHeightInput] = useState("");

  const hydratedRef = useRef(false);
  const petHydratedRef = useRef(false);
  const xpBaselineRef = useRef<boolean | null>(null);
  const saveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const petSaveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Sign in anonymously (or resume the existing session) and load saved progress + pet stats.
  useEffect(() => {
    let cancelled = false;

    const loadAll = async () => {
      const { data: sessionData } = await supabase.auth.getSession();
      let userId = sessionData.session?.user.id;

      if (!userId) {
        const { data, error } = await supabase.auth.signInAnonymously();
        if (error || !data.user) {
          if (!cancelled) setSyncStatus("error");
          return;
        }
        userId = data.user.id;
      }

      const [progressRes, petRes] = await Promise.all([
        supabase
          .from("user_progress")
          .select("goal, frequency, checked, gender, weight_kg, height_cm, current_week")
          .eq("user_id", userId)
          .maybeSingle(),
        supabase
          .from("user_pet_stats")
          .select("pet_type, aura_color, total_xp, current_level, streak_days, last_completed_date, created_at, total_str")
          .eq("user_id", userId)
          .maybeSingle(),
      ]);

      if (cancelled) return;

      if (progressRes.data) {
        setGoal(progressRes.data.goal as Goal);
        setFrequency(progressRes.data.frequency as Frequency);
        setChecked((progressRes.data.checked as Record<string, boolean>) ?? {});
        setGender((progressRes.data.gender as Gender) ?? null);
        setWeightInput(progressRes.data.weight_kg != null ? String(progressRes.data.weight_kg) : "");
        setHeightInput(progressRes.data.height_cm != null ? String(progressRes.data.height_cm) : "");
        setCurrentWeek(progressRes.data.current_week ?? 1);
      }

      if (petRes.data) {
        setPetType(petRes.data.pet_type as PetType);
        setAuraColor(petRes.data.aura_color as AuraColor);
        setPetStats({
          totalXp: petRes.data.total_xp,
          currentLevel: petRes.data.current_level,
          streakDays: petRes.data.streak_days,
          lastCompletedDate: petRes.data.last_completed_date,
          createdAt: petRes.data.created_at,
          totalStr: petRes.data.total_str ?? 0,
        });
      }

      hydratedRef.current = true;
      petHydratedRef.current = true;
      setDataLoaded(true);
      setSyncStatus(progressRes.error || petRes.error ? "error" : "synced");
    };

    loadAll();

    return () => {
      cancelled = true;
    };
  }, []);

  // Debounced auto-save whenever goal, frequency, checklist, or personal metrics change.
  useEffect(() => {
    if (!hydratedRef.current) return;

    if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);

    saveTimeoutRef.current = setTimeout(async () => {
      const { data: sessionData } = await supabase.auth.getSession();
      const userId = sessionData.session?.user.id;
      if (!userId) return;

      setSyncStatus("saving");
      const { error } = await supabase.from("user_progress").upsert({
        user_id: userId,
        goal,
        frequency,
        checked,
        gender,
        weight_kg: weightInput ? Number(weightInput) : null,
        height_cm: heightInput ? Number(heightInput) : null,
        current_week: currentWeek,
        updated_at: new Date().toISOString(),
      });
      setSyncStatus(error ? "error" : "synced");
    }, 600);

    return () => {
      if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    };
  }, [goal, frequency, checked, gender, weightInput, heightInput, currentWeek]);

  // Debounced auto-save whenever the pet customization or Total Pet Power changes.
  useEffect(() => {
    if (!petHydratedRef.current) return;

    if (petSaveTimeoutRef.current) clearTimeout(petSaveTimeoutRef.current);

    petSaveTimeoutRef.current = setTimeout(async () => {
      const { data: sessionData } = await supabase.auth.getSession();
      const userId = sessionData.session?.user.id;
      if (!userId) return;

      await supabase.from("user_pet_stats").upsert({
        user_id: userId,
        pet_type: petType,
        aura_color: auraColor,
        total_str: petStats.totalStr,
      });
    }, 600);

    return () => {
      if (petSaveTimeoutRef.current) clearTimeout(petSaveTimeoutRef.current);
    };
  }, [petType, auraColor, petStats.totalStr]);

  // Award +100 XP, bump the streak, and persist when the active day first hits
  // 100% in this session (guarded against re-awarding on reload or re-toggling).
  const awardXpForDayCompletion = () => {
    setPetStats((prev) => {
      const today = todayDateStr();
      if (prev.lastCompletedDate === today) return prev;

      const newStreak = prev.lastCompletedDate === yesterdayDateStr() ? prev.streakDays + 1 : 1;
      const newTotalXp = prev.totalXp + XP_PER_DAY_COMPLETION;
      const newLevel = Math.floor(newTotalXp / XP_PER_LEVEL) + 1;
      const next: PetStats = {
        ...prev,
        totalXp: newTotalXp,
        currentLevel: newLevel,
        streakDays: newStreak,
        lastCompletedDate: today,
      };

      supabase.auth.getSession().then(({ data }) => {
        const userId = data.session?.user.id;
        if (!userId) return;
        supabase.from("user_pet_stats").upsert({
          user_id: userId,
          total_xp: newTotalXp,
          current_level: newLevel,
          streak_days: newStreak,
          last_completed_date: today,
        });
      });

      return next;
    });
  };

  const days = WORKOUTS[goal][frequency];
  const safeActiveDay = activeDay < days.length ? activeDay : 0;
  const exercises = days[safeActiveDay];
  const dayKeyFor = (dayIdx: number) => `${goal}-${frequency}-w${currentWeek}-${dayIdx}`;
  const dayKey = dayKeyFor(safeActiveDay);

  const selectGoal = (next: Goal) => {
    setGoal(next);
    setActiveDay(0);
  };

  const selectFrequency = (next: Frequency) => {
    setFrequency(next);
    setActiveDay(0);
  };

  const toggleExercise = (exerciseName: string) => {
    const key = `${dayKey}-${exerciseName}`;
    setChecked((prev) => {
      const wasChecked = !!prev[key];
      const next = { ...prev, [key]: !wasChecked };
      const justCompleted =
        !wasChecked &&
        exercises.every((e) => (e.name === exerciseName ? true : next[`${dayKey}-${e.name}`]));
      if (justCompleted) {
        setShowModal(true);
      }
      return next;
    });

    // Total Pet Power is a permanent, ever-climbing score: +15 per check,
    // -15 per uncheck, never reset by day/week rollover. Clamped at 0 so
    // accidental rapid-toggling can't push it negative.
    setPetStats((prev) => {
      const wasChecked = !!checked[key];
      const delta = wasChecked ? -STR_PER_EXERCISE : STR_PER_EXERCISE;
      return { ...prev, totalStr: Math.max(0, prev.totalStr + delta) };
    });
  };

  const progressToNextWeek = () => {
    setCurrentWeek((w) => w + 1);
    setActiveDay(0);
    setShowModal(false);
  };

  const completedCount = exercises.filter((e) => checked[`${dayKey}-${e.name}`]).length;
  const isDayComplete = exercises.length > 0 && completedCount === exercises.length;
  const isWeekComplete = days.every((dayExercises, idx) =>
    dayExercises.every((e) => checked[`${dayKeyFor(idx)}-${e.name}`])
  );
  const hp = exercises.length
    ? Math.round(20 + 80 * (completedCount / exercises.length))
    : 20;
  const activeAura = AURAS.find((a) => a.id === auraColor)!;
  const completionPct = exercises.length
    ? Math.round((completedCount / exercises.length) * 100)
    : 0;
  const petMood = getPetMood(completionPct);
  const petStatus = PET_STATUS[petMood];
  const petEvolutionState = getPetEvolutionState(completionPct, petStats.streakDays);
  const xpIntoLevel = petStats.totalXp % XP_PER_LEVEL;
  const weeksActive = weeksSince(petStats.createdAt);
  const weightKg = weightInput ? Number(weightInput) : null;
  const hasMetrics = !!(gender && weightKg && weightKg > 0);
  const bestTargetExercise = hasMetrics
    ? exercises
        .map((e) => ({ name: e.name, target: getTargetWeightKg(e.name, weightKg, gender) }))
        .filter((e): e is { name: string; target: number } => e.target !== null)
        .sort((a, b) => b.target - a.target)[0]
    : undefined;

  // Award day-completion XP only on a real false -> true transition in this
  // session, not on initial load of an already-completed checklist. `dataLoaded`
  // is a state (not just a ref) so this effect is guaranteed to fire once right
  // when loading finishes and establish the baseline, even if isDayComplete
  // itself doesn't change value at that exact moment.
  useEffect(() => {
    if (!dataLoaded) return;

    if (xpBaselineRef.current === null) {
      xpBaselineRef.current = isDayComplete;
      return;
    }

    if (isDayComplete && !xpBaselineRef.current) {
      awardXpForDayCompletion();
    }
    xpBaselineRef.current = isDayComplete;
  }, [isDayComplete, dataLoaded]);

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col">
      {/* Header */}
      <header className="border-b border-zinc-800/80 bg-zinc-950/80 backdrop-blur sticky top-0 z-20">
        <div className="max-w-3xl mx-auto px-6 py-5 flex items-center justify-between gap-4">
          <div>
            <p className="text-sm text-zinc-400 flex items-center gap-2">
              Welcome back,
              <span
                className={`text-[10px] font-semibold uppercase tracking-wider transition-colors ${
                  syncStatus === "error" ? "text-red-400" : "text-zinc-500"
                }`}
              >
                {syncStatus === "loading" && "Loading…"}
                {syncStatus === "saving" && "Saving…"}
                {syncStatus === "synced" && "Synced ✓"}
                {syncStatus === "error" && "Sync error"}
              </span>
            </p>
            <h1 className="text-xl font-bold tracking-tight">
              Let&apos;s crush today&apos;s session{" "}
              <span className="text-lime-400">⚡</span>
            </h1>
          </div>
          <a
            href="#"
            className="flex items-center gap-2 rounded-full border border-lime-400/30 bg-lime-400/5 px-4 py-2 text-xs font-semibold text-lime-400 hover:bg-lime-400/15 transition-colors whitespace-nowrap"
          >
            <span className="size-1.5 rounded-full bg-lime-400 animate-pulse" />
            @your.tiktok
          </a>
        </div>
      </header>

      <main className="flex-1 max-w-3xl w-full mx-auto px-6 py-8 flex flex-col gap-8">
        {/* User Metrics — used to estimate personalized starting weights */}
        <section className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5">
          <div className="flex items-center justify-between mb-1">
            <h2 className="text-xs font-semibold uppercase tracking-widest text-zinc-500">
              Your Stats
            </h2>
            {hasMetrics && (
              <span className="text-[10px] font-bold uppercase tracking-wider text-lime-400">
                Saved ✓
              </span>
            )}
          </div>
          <p className="text-xs text-zinc-500 mb-4">
            Used to estimate a safe starting weight for your lifts.
          </p>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="col-span-2 sm:col-span-1">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-2">
                Gender
              </p>
              <div className="flex gap-2">
                {(["male", "female"] as Gender[]).map((g) => (
                  <button
                    key={g}
                    onClick={() => setGender(g)}
                    className={`flex-1 rounded-xl border px-3 py-2.5 text-xs font-bold capitalize transition-all ${
                      gender === g
                        ? "border-lime-400 bg-lime-400 text-zinc-950"
                        : "border-zinc-800 bg-zinc-950 text-zinc-300 hover:border-zinc-700"
                    }`}
                  >
                    {g}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-2">
                Weight (kg)
              </p>
              <input
                type="number"
                min={0}
                inputMode="decimal"
                value={weightInput}
                onChange={(e) => setWeightInput(e.target.value)}
                placeholder="70"
                className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-600 outline-none focus:border-lime-400 transition-colors"
              />
            </div>

            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-2">
                Height (cm)
              </p>
              <input
                type="number"
                min={0}
                inputMode="decimal"
                value={heightInput}
                onChange={(e) => setHeightInput(e.target.value)}
                placeholder="175"
                className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-600 outline-none focus:border-lime-400 transition-colors"
              />
            </div>
          </div>

          {!hasMetrics && (
            <p className="mt-3 text-xs text-zinc-500">
              🎯 Enter your stats to see target weights for each exercise.
            </p>
          )}
        </section>

        {/* Goal Selector */}
        <section>
          <h2 className="text-xs font-semibold uppercase tracking-widest text-zinc-500 mb-3">
            Goal
          </h2>
          <div className="grid grid-cols-2 gap-3">
            {(
              [
                { id: "fatLoss", label: "Fat Loss" },
                { id: "muscle", label: "Muscle Building" },
              ] as { id: Goal; label: string }[]
            ).map((opt) => (
              <button
                key={opt.id}
                onClick={() => selectGoal(opt.id)}
                className={`rounded-2xl border px-4 py-4 text-sm font-bold transition-all ${
                  goal === opt.id
                    ? "border-lime-400 bg-lime-400 text-zinc-950 shadow-[0_0_25px_-5px_rgba(163,230,53,0.7)]"
                    : "border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-zinc-700"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </section>

        {/* Frequency Selector */}
        <section>
          <h2 className="text-xs font-semibold uppercase tracking-widest text-zinc-500 mb-3">
            Frequency
          </h2>
          <div className="grid grid-cols-2 gap-3">
            {(
              [
                { id: 2, label: "2 Days / Week" },
                { id: 3, label: "3 Days / Week" },
              ] as { id: Frequency; label: string }[]
            ).map((opt) => (
              <button
                key={opt.id}
                onClick={() => selectFrequency(opt.id)}
                className={`rounded-2xl border px-4 py-4 text-sm font-bold transition-all ${
                  frequency === opt.id
                    ? "border-lime-400 bg-lime-400 text-zinc-950 shadow-[0_0_25px_-5px_rgba(163,230,53,0.7)]"
                    : "border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-zinc-700"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </section>

        {/* Day Tabs */}
        <section>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-xs font-semibold uppercase tracking-widest text-zinc-500">
              Day
            </h2>
            <span className="text-xs font-bold text-lime-400">Week {currentWeek}</span>
          </div>
          <div className="flex gap-2">
            {days.map((_, idx) => (
              <button
                key={idx}
                onClick={() => setActiveDay(idx)}
                className={`flex-1 rounded-xl py-2.5 text-sm font-semibold transition-all ${
                  activeDay === idx
                    ? "bg-zinc-100 text-zinc-950"
                    : "bg-zinc-900 text-zinc-400 hover:bg-zinc-800"
                }`}
              >
                Day {idx + 1}
              </button>
            ))}
          </div>
        </section>

        {/* Workout List */}
        <section className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold">
              {goal === "fatLoss" ? "Fat Loss" : "Muscle Building"} — Day {activeDay + 1}
            </h2>
            <span className="text-sm font-semibold text-lime-400">
              {completedCount}/{exercises.length}
            </span>
          </div>

          <div className="h-1.5 w-full rounded-full bg-zinc-800 overflow-hidden mb-5">
            <div
              className="h-full bg-lime-400 transition-all duration-500 ease-out"
              style={{
                width: `${exercises.length ? (completedCount / exercises.length) * 100 : 0}%`,
              }}
            />
          </div>

          <ul className="flex flex-col gap-2">
            {exercises.map((exercise) => {
              const key = `${dayKey}-${exercise.name}`;
              const isChecked = !!checked[key];
              const targetWeight = getTargetWeightKg(exercise.name, weightKg, gender);
              return (
                <li key={exercise.name}>
                  <label
                    className={`flex items-center gap-3 rounded-xl border px-4 py-3.5 cursor-pointer transition-all ${
                      isChecked
                        ? "border-zinc-800 bg-zinc-900/40"
                        : "border-zinc-800 bg-zinc-900 hover:border-zinc-700"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => toggleExercise(exercise.name)}
                      className="peer sr-only"
                    />
                    <span
                      className={`flex size-5 shrink-0 items-center justify-center rounded-md border-2 transition-all ${
                        isChecked
                          ? "border-lime-400 bg-lime-400"
                          : "border-zinc-600"
                      }`}
                    >
                      {isChecked && (
                        <svg
                          viewBox="0 0 24 24"
                          className="size-3.5 text-zinc-950"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth={4}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="M20 6 9 17l-5-5" />
                        </svg>
                      )}
                    </span>

                    <ExerciseThumb
                      image={exercise.image}
                      alt={exercise.name}
                      faded={isChecked}
                    />

                    <span className="flex flex-col min-w-0">
                      <span
                        className={`text-sm font-medium transition-all duration-300 truncate ${
                          isChecked
                            ? "line-through text-zinc-600 opacity-60"
                            : "text-zinc-100"
                        }`}
                      >
                        {exercise.name}
                      </span>
                      <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span
                          className={`text-xs text-slate-400 transition-all duration-300 ${
                            isChecked
                              ? "line-through text-slate-600 opacity-60"
                              : ""
                          }`}
                        >
                          {exercise.sets} Sets x {exercise.reps} Reps
                        </span>
                        {targetWeight !== null && (
                          <span
                            className={`inline-flex items-center gap-1 rounded-full border border-lime-400/30 bg-lime-400/10 px-2 py-0.5 text-[10px] font-bold text-lime-400 shadow-[0_0_8px_-2px_rgba(163,230,53,0.8)] transition-all duration-300 ${
                              isChecked ? "opacity-40" : ""
                            }`}
                          >
                            🎯 Target Weight: {targetWeight} kg
                          </span>
                        )}
                      </span>
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
        </section>

        {/* Pet Widget */}
        <section className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5">
          <h2 className="text-xs font-semibold uppercase tracking-widest text-zinc-500 mb-4">
            Virtual Fitness Pet
          </h2>

          {/* Live mood banner — keyed so it replays the fade-in whenever the mood changes */}
          <div
            key={petMood}
            className="mb-5 flex items-center gap-3 rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-3 animate-[fadeIn_0.4s_ease-out]"
          >
            <span className="text-2xl shrink-0">{petStatus.emoji}</span>
            <div className="min-w-0">
              <p className="text-sm font-bold text-lime-400 transition-colors duration-300">
                {petStatus.text}
              </p>
              <p className="text-xs text-zinc-500 truncate">{petStatus.hint}</p>
            </div>
            <span className="ml-auto shrink-0 text-xs font-semibold text-zinc-400">
              {completionPct}%
            </span>
          </div>

          <div className="flex flex-col sm:flex-row gap-5">
            {/* Customizer */}
            <div className="flex flex-col gap-4 sm:w-44 shrink-0">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-2">
                  Pet Type
                </p>
                <div className="flex flex-wrap gap-2">
                  {PET_TYPES.map((pet) => (
                    <button
                      key={pet.id}
                      onClick={() => setPetType(pet.id)}
                      title={pet.label}
                      className={`flex size-11 items-center justify-center rounded-xl border p-1 transition-all ${
                        petType === pet.id
                          ? "border-lime-400 bg-lime-400/10 scale-105"
                          : "border-zinc-800 bg-zinc-900 hover:border-zinc-700"
                      }`}
                    >
                      <Image
                        src={petImageSrc(pet.id, "normal")}
                        alt={pet.label}
                        width={36}
                        height={36}
                        unoptimized
                        className="object-contain"
                      />
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-2">
                  Aura Color
                </p>
                <div className="flex gap-2">
                  {AURAS.map((aura) => (
                    <button
                      key={aura.id}
                      onClick={() => setAuraColor(aura.id)}
                      title={aura.label}
                      className={`size-8 rounded-full border-2 transition-all ${
                        auraColor === aura.id
                          ? "border-zinc-100 scale-110"
                          : "border-zinc-700"
                      }`}
                      style={{ backgroundColor: aura.hex }}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* Avatar + Stats */}
            <div className="flex flex-1 items-center gap-5">
              <div
                className="flex size-24 shrink-0 items-center justify-center transition-all duration-500"
                style={
                  {
                    "--aura-glow": activeAura.hex,
                    animation: "auraPulse 2.4s ease-in-out infinite",
                  } as React.CSSProperties
                }
              >
                <PetAvatar petType={petType} state={petEvolutionState} size={68} />
              </div>

              <div className="flex-1 grid grid-cols-3 gap-2">
                <div className="rounded-xl border border-zinc-800 bg-zinc-950 px-2 py-2.5 text-center">
                  <p className="text-[9px] font-semibold uppercase tracking-wider text-zinc-500">
                    HP
                  </p>
                  <p className="text-sm font-extrabold text-lime-400 transition-all duration-500">
                    {hp}%
                  </p>
                </div>
                <div className="rounded-xl border border-zinc-800 bg-zinc-950 px-2 py-2.5 text-center">
                  <p className="text-[9px] font-semibold uppercase tracking-wider text-zinc-500">
                    Global STR
                  </p>
                  <p className="text-sm font-extrabold text-zinc-100 transition-all duration-500">
                    {petStats.totalStr}
                  </p>
                </div>
                <div className="rounded-xl border border-zinc-800 bg-zinc-950 px-2 py-2.5 text-center">
                  <p className="text-[9px] font-semibold uppercase tracking-wider text-zinc-500">
                    Level
                  </p>
                  <p
                    className={`text-sm font-extrabold ${
                      isDayComplete ? "text-lime-400" : "text-zinc-100"
                    }`}
                    style={
                      isDayComplete
                        ? { animation: "levelFlash 0.9s ease-in-out infinite" }
                        : undefined
                    }
                  >
                    {isDayComplete ? "LEVEL UP! ⚡" : "Lv.1"}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Persistent Pet Profile — Global Level, XP, Streak, Member Weeks */}
          <div className="mt-5 rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-4">
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm font-extrabold text-zinc-100">
                Global Lv. {petStats.currentLevel}
              </p>
              <div className="flex items-center gap-3">
                <span className="text-xs font-bold text-orange-400">
                  🔥 {petStats.streakDays} Day Streak!
                </span>
                <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                  Member Week {weeksActive}
                </span>
              </div>
            </div>
            <div className="h-2 w-full rounded-full bg-zinc-800 overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-500 ease-out"
                style={{
                  width: `${xpIntoLevel}%`,
                  backgroundColor: activeAura.hex,
                }}
              />
            </div>
            <p className="mt-1.5 text-[10px] font-semibold text-zinc-500">
              {xpIntoLevel}/{XP_PER_LEVEL} XP to Lv. {petStats.currentLevel + 1}
            </p>
          </div>
        </section>

        {/* VIP Training Funnel */}
        <section
          className="relative overflow-hidden rounded-2xl border-2 p-6"
          style={{
            borderColor: activeAura.hex,
            background:
              "radial-gradient(circle at 50% 0%, rgba(255,255,255,0.05), transparent 60%), #09090b",
            boxShadow: `0 0 40px -12px ${activeAura.hex}99`,
          }}
        >
          <h2
            className="text-lg font-extrabold uppercase tracking-tight leading-snug mb-2"
            style={{ color: activeAura.hex }}
          >
            🦾 Elevate Your Fitness: VIP Online Coaching with Coach Patrick
          </h2>
          <p className="text-sm text-zinc-400 mb-5">
            Go beyond the basic setup. Get a 100% customized workout &amp; nutrition plan
            inside our premium trainer app.
          </p>

          <ul className="flex flex-col gap-3 mb-6">
            {[
              {
                emoji: "🎯",
                title: "Custom Workout Programming",
                desc: "Tailored strictly to your goals, equipment, and schedule.",
              },
              {
                emoji: "🥗",
                title: "Personalized Nutrition & Macro Guide",
                desc: "No starving, just sustainable results.",
              },
              {
                emoji: "📲",
                title: "Premium Mobile App Access",
                desc: "Track workouts, log weights, sync Apple Watch / FitBit.",
              },
              {
                emoji: "💬",
                title: "1-on-1 Direct Chat & Weekly Accountability Checks",
                desc: "Stay on track with Coach Patrick every step of the way.",
              },
            ].map((item) => (
              <li key={item.title} className="flex items-start gap-3">
                <span className="text-xl shrink-0">{item.emoji}</span>
                <div>
                  <p className="text-sm font-bold text-zinc-100">{item.title}</p>
                  <p className="text-xs text-zinc-400">{item.desc}</p>
                </div>
              </li>
            ))}
          </ul>

          <a
            href={TRAINER_PLATFORM_URL}
            className="flex items-center justify-center rounded-full px-6 py-4 text-base font-extrabold text-zinc-950 text-center transition-transform hover:scale-[1.02]"
            style={
              {
                backgroundColor: activeAura.hex,
                "--cta-glow": activeAura.hex,
                animation: "ctaPulse 1.8s ease-in-out infinite",
              } as React.CSSProperties
            }
          >
            Apply for VIP Online Training 🚀
          </a>
        </section>

        {/* Newsletter Lead Capture */}
        <NewsletterCard />

        {/* spacer so sticky banner doesn't cover content */}
        <div className="h-4" />
      </main>

      {/* Day Smashed Modal — Fitness Pet Share Card */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm px-6 animate-[fadeIn_0.2s_ease-out]">
          <div className="w-full max-w-sm animate-[popIn_0.3s_ease-out]">
            {/* Rare-card frame */}
            <div
              className="relative overflow-hidden rounded-3xl border-2 p-7 text-center"
              style={{
                borderColor: activeAura.hex,
                background:
                  "radial-gradient(circle at 50% 0%, rgba(255,255,255,0.06), transparent 60%), #09090b",
                boxShadow: `0 0 50px -10px ${activeAura.hex}99, 0 0 100px -20px ${activeAura.hex}55`,
              }}
            >
              <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-zinc-500 mb-5">
                Fitness Pet Card
              </p>

              <div
                className="mx-auto mb-4 flex size-28 items-center justify-center"
                style={
                  {
                    "--aura-glow": activeAura.hex,
                    animation: "auraPulse 2.4s ease-in-out infinite",
                  } as React.CSSProperties
                }
              >
                <PetAvatar petType={petType} state={petEvolutionState} size={84} />
              </div>

              <p className="text-base mb-2">{PET_STATUS.full.emoji}</p>

              <h3
                className="text-2xl font-extrabold uppercase tracking-tight mb-1"
                style={{ color: activeAura.hex }}
              >
                Day {activeDay + 1} Cleaned ⚡
              </h3>
              <p className="text-xs font-semibold uppercase tracking-widest text-zinc-400 mb-1">
                Mission Accomplished
              </p>
              <p className="text-sm font-semibold text-zinc-200 mb-5">
                You kept your pet alive today! 🏆
              </p>

              {/* Total Pet Power — the headline stat of the card */}
              <div className="mb-5">
                <p className="inline-flex items-center gap-1.5 rounded-full border border-zinc-800 bg-zinc-950/80 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-zinc-400 mb-2">
                  👑 Community Rank Score
                </p>
                <p
                  className="text-5xl font-black tracking-tight"
                  style={{
                    color: activeAura.hex,
                    textShadow: `0 0 8px ${activeAura.hex}, 0 0 24px ${activeAura.hex}, 0 0 48px ${activeAura.hex}99`,
                    animation: "auraTextPulse 2.2s ease-in-out infinite",
                  }}
                >
                  {petStats.totalStr}
                </p>
                <p className="text-[10px] font-semibold uppercase tracking-widest text-zinc-500 mt-1">
                  Total Pet Power
                </p>
              </div>

              <div className="grid grid-cols-3 gap-2 mb-5">
                <div className="rounded-xl border border-zinc-800 bg-zinc-950/80 px-2 py-3 text-center">
                  <p className="text-[9px] font-semibold uppercase tracking-wider text-zinc-500">
                    HP
                  </p>
                  <p className="text-sm font-extrabold text-lime-400">100%</p>
                </div>
                <div className="rounded-xl border border-zinc-800 bg-zinc-950/80 px-2 py-3 text-center">
                  <p className="text-[9px] font-semibold uppercase tracking-wider text-zinc-500">
                    STR
                  </p>
                  <p className="text-sm font-extrabold text-zinc-100">Max</p>
                </div>
                <div className="rounded-xl border border-zinc-800 bg-zinc-950/80 px-2 py-3 text-center">
                  <p className="text-[9px] font-semibold uppercase tracking-wider text-zinc-500">
                    Level
                  </p>
                  <p
                    className="text-sm font-extrabold"
                    style={{
                      color: activeAura.hex,
                      animation: "levelFlash 0.9s ease-in-out infinite",
                    }}
                  >
                    UP!
                  </p>
                </div>
              </div>

              {bestTargetExercise && (
                <div className="rounded-xl border border-lime-400/30 bg-lime-400/10 px-4 py-3 mb-5 shadow-[0_0_18px_-6px_rgba(163,230,53,0.8)]">
                  <p className="text-[9px] font-semibold uppercase tracking-wider text-lime-400/80">
                    🎯 Top Lift Target
                  </p>
                  <p className="text-sm font-extrabold text-lime-400">
                    {bestTargetExercise.name} — {bestTargetExercise.target} kg
                  </p>
                </div>
              )}

              <div className="rounded-xl border border-zinc-800 bg-zinc-950/80 px-4 py-3 mb-5">
                <p className="text-sm font-extrabold" style={{ color: activeAura.hex }}>
                  Global Lv. {petStats.currentLevel} · {petStats.totalXp} XP
                </p>
                <p className="text-xs font-bold text-orange-400 mt-0.5">
                  🔥 {petStats.streakDays} Day Streak!
                </p>
              </div>

              <p
                className="text-[10px] font-bold uppercase tracking-widest"
                style={{ color: activeAura.hex }}
              >
                Powered by {CHANNEL_NAME} Trainer App
              </p>
            </div>

            <div className="flex flex-col gap-2 mt-5">
              {isWeekComplete && (
                <button
                  onClick={progressToNextWeek}
                  className="rounded-full px-5 py-3 text-sm font-bold text-zinc-950 transition-all animate-[popIn_0.3s_ease-out]"
                  style={{
                    backgroundColor: activeAura.hex,
                    boxShadow: `0 0 24px -4px ${activeAura.hex}`,
                  }}
                >
                  Progress to Next Week 🚀
                </button>
              )}
              <button
                onClick={() => setShowModal(false)}
                className="rounded-full bg-lime-400 px-5 py-3 text-sm font-bold text-zinc-950 hover:bg-lime-300 transition-colors"
              >
                Nice! Close
              </button>
              <a
                href="#"
                className="rounded-full border border-zinc-700 px-5 py-3 text-sm font-semibold text-zinc-300 hover:border-zinc-600 transition-colors"
              >
                Share to TikTok
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Sticky TikTok Banner */}
      <div className="sticky bottom-0 z-10 border-t border-zinc-800 bg-zinc-950/90 backdrop-blur">
        <div className="max-w-3xl mx-auto px-6 py-3.5 flex items-center justify-between gap-4">
          <p className="text-sm font-medium text-zinc-300">
            Want daily fitness tips &amp; form guides?{" "}
            <span className="text-zinc-500 hidden sm:inline">
              Follow me on TikTok!
            </span>
          </p>
          <a
            href="#"
            className="shrink-0 rounded-full bg-lime-400 px-5 py-2.5 text-sm font-bold text-zinc-950 shadow-[0_0_20px_-4px_rgba(163,230,53,0.8)] hover:bg-lime-300 transition-colors"
          >
            Follow on TikTok
          </a>
        </div>
      </div>
    </div>
  );
}
