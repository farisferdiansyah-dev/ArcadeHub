"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createSessionId, EmbeddedGameProps } from "@/lib/gameRuntime";

const WORD_TIERS: string[][] = [
  ["kode", "data", "skor", "maju", "aksi", "peta", "kota", "api", "batu", "bola", "lari", "pintu", "layar", "kunci"],
  ["labirin", "strategi", "kompilasi", "jaringan", "karakter", "tantangan", "kecepatan", "ketepatan", "peringkat", "pemain"],
  ["algoritma", "webassembly", "sinkronisasi", "kriptografi", "optimisasi", "arsitektur", "performa", "integritas", "rekomendasi"],
];

const DURATION_SECONDS = 45;

function pickWord(wordsSolved: number, prevWord?: string): string {
  const tier = wordsSolved >= 16 ? 2 : wordsSolved >= 7 ? 1 : 0;
  const pool = WORD_TIERS[tier];
  const candidates = prevWord && pool.length > 1 ? pool.filter((w) => w !== prevWord) : pool;
  return candidates[Math.floor(Math.random() * candidates.length)];
}

export function evaluateTypedDelta(
  prevTyped: string,
  rawNext: string,
  targetWord: string
): { clean: string; addedChars: number; addedCorrect: number; wordCompleted: boolean } {
  const trimmedStart = rawNext.toLowerCase().trimStart();
  const trimmedBoth = trimmedStart.trimEnd();
  const wordCompleted = trimmedBoth === targetWord;
  const effective = wordCompleted ? trimmedBoth : trimmedStart;

  let addedChars = 0;
  let addedCorrect = 0;
  if (effective.length > prevTyped.length) {
    for (let idx = prevTyped.length; idx < effective.length; idx++) {
      addedChars += 1;
      if (effective[idx] === targetWord[idx]) {
        addedCorrect += 1;
      }
    }
  }
  return { clean: effective, addedChars, addedCorrect, wordCompleted };
}

export default function TypeRushGame({ onSessionEnd, onStateChange }: EmbeddedGameProps) {
  const [phase, setPhase] = useState<"ready" | "playing" | "finished">("playing");
  const [targetWord, setTargetWord] = useState(() => pickWord(0));
  const [typed, setTyped] = useState("");
  const [timeLeft, setTimeLeft] = useState(DURATION_SECONDS);
  const [wordsSolved, setWordsSolved] = useState(0);
  const [score, setScore] = useState(0);
  const [totalChars, setTotalChars] = useState(0);
  const [correctChars, setCorrectChars] = useState(0);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const focusTimerRef = useRef<number | null>(null);
  const startTimeRef = useRef(Date.now());
  const reportedRef = useRef(false);
  const scoreRef = useRef(0);

  useEffect(() => {
    focusTimerRef.current = window.setTimeout(() => {
      focusTimerRef.current = null;
      inputRef.current?.focus();
    }, 50);
    return () => {
      if (focusTimerRef.current !== null) {
        window.clearTimeout(focusTimerRef.current);
        focusTimerRef.current = null;
      }
    };
  }, []);

  const finishGame = useCallback(() => {
    setPhase("finished");
    if (reportedRef.current) return;
    reportedRef.current = true;
    const dur = Math.max(1, Math.round((Date.now() - startTimeRef.current) / 1000));
    onSessionEnd({
      score: scoreRef.current,
      durationSeconds: dur,
      sessionId: createSessionId("type-rush"),
      outcome: "completed",
    });
    onStateChange?.("completed");
  }, [onSessionEnd, onStateChange]);

  const startGame = () => {
    setTargetWord(pickWord(0));
    setTyped("");
    setTimeLeft(DURATION_SECONDS);
    setWordsSolved(0);
    setScore(0);
    scoreRef.current = 0;
    setTotalChars(0);
    setCorrectChars(0);
    startTimeRef.current = Date.now();
    reportedRef.current = false;
    setPhase("playing");
    onStateChange?.("playing");
    if (focusTimerRef.current !== null) window.clearTimeout(focusTimerRef.current);
    focusTimerRef.current = window.setTimeout(() => {
      focusTimerRef.current = null;
      inputRef.current?.focus();
    }, 50);
  };

  useEffect(() => {
    if (phase !== "playing") return;
    const id = window.setInterval(() => {
      setTimeLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [phase]);

  useEffect(() => {
    if (phase === "playing" && timeLeft === 0) {
      finishGame();
    }
  }, [phase, timeLeft, finishGame]);

  const handleInput = (val: string) => {
    if (phase !== "playing") return;
    const { clean, addedChars, addedCorrect, wordCompleted } = evaluateTypedDelta(
      typed,
      val,
      targetWord
    );

    if (addedChars > 0) {
      setTotalChars((t) => t + addedChars);
      if (addedCorrect > 0) {
        setCorrectChars((c) => c + addedCorrect);
      }
    }

    if (wordCompleted) {
      const nextSolved = wordsSolved + 1;
      const tierBonus = nextSolved >= 16 ? 30 : nextSolved >= 7 ? 20 : 10;
      const nextScore = score + targetWord.length * 10 + tierBonus;
      setWordsSolved(nextSolved);
      setScore(nextScore);
      scoreRef.current = nextScore;
      setTyped("");
      setTargetWord(pickWord(nextSolved, targetWord));
    } else {
      setTyped(clean);
    }
  };

  const elapsedMin = Math.max(1 / 60, (DURATION_SECONDS - timeLeft) / 60);
  const wpm = Math.round(correctChars / 5 / elapsedMin);
  const accuracy = totalChars > 0 ? Math.round((correctChars / totalChars) * 100) : 100;

  return (
    <div className="flex flex-col items-center gap-5 bg-ink p-6 text-paper">
      <div className="flex w-full max-w-md flex-wrap items-center justify-between gap-2 font-mono text-xs uppercase">
        <span>Skor: <strong className="text-crimson">{score}</strong></span>
        <span>WPM: {wpm}</span>
        <span>Akurasi: {accuracy}%</span>
        <span>Waktu: {timeLeft}d</span>
      </div>

      {phase === "ready" && (
        <div className="flex flex-col items-center gap-3 py-8 text-center">
          <p className="font-display text-2xl font-bold">Type Rush — Kebut Ketik</p>
          <p className="max-w-sm text-xs text-paper/80">
            Ketik setiap kata secepat dan seakurat mungkin dalam {DURATION_SECONDS} detik. Kesulitan kata meningkat otomatis.
          </p>
          <button
            type="button"
            onClick={startGame}
            className="mt-2 border-2 border-paper bg-crimson px-6 py-2.5 font-mono text-xs font-bold uppercase text-white hover:bg-crimson-dark"
          >
            Mulai Mengetik
          </button>
        </div>
      )}

      {phase === "playing" && (
        <div className="flex w-full max-w-md flex-col items-center gap-5 py-4">
          <div className="flex flex-wrap justify-center gap-1 border-2 border-paper/30 bg-white/5 px-6 py-5 font-mono text-3xl font-bold tracking-widest">
            {targetWord.split("").map((ch, idx) => {
              const userCh = typed[idx];
              const cls =
                userCh === undefined
                  ? "text-paper/60"
                  : userCh === ch
                  ? "text-paper"
                  : "text-crimson underline";
              return (
                <span key={idx} className={cls}>
                  {ch}
                </span>
              );
            })}
          </div>

          <input
            ref={inputRef}
            type="text"
            value={typed}
            onChange={(e) => handleInput(e.target.value)}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            aria-label="Ketik kata di sini"
            placeholder="Ketik kata di atas..."
            className="w-full border-2 border-paper bg-paper px-4 py-3 text-center font-mono text-base font-bold text-ink focus:border-crimson focus:outline-none"
          />
        </div>
      )}

      {phase === "finished" && (
        <div role="status" className="flex flex-col items-center gap-3 py-6 text-center">
          <p className="font-display text-2xl font-bold text-paper">Waktu Habis!</p>
          <div className="grid grid-cols-3 gap-4 border-2 border-paper/30 bg-white/5 px-6 py-4 font-mono text-xs">
            <div>
              <p className="text-paper/60">Kata</p>
              <p className="mt-1 text-lg font-bold text-paper">{wordsSolved}</p>
            </div>
            <div>
              <p className="text-paper/60">WPM</p>
              <p className="mt-1 text-lg font-bold text-crimson">{wpm}</p>
            </div>
            <div>
              <p className="text-paper/60">Akurasi</p>
              <p className="mt-1 text-lg font-bold text-paper">{accuracy}%</p>
            </div>
          </div>
          <button
            type="button"
            onClick={startGame}
            className="mt-2 border-2 border-paper bg-crimson px-6 py-2.5 font-mono text-xs font-bold uppercase text-white hover:bg-crimson-dark"
          >
            Main Lagi
          </button>
        </div>
      )}
    </div>
  );
}

