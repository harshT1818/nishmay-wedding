"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";

import { MotionConfig } from "framer-motion";

import type { L, Lang } from "@/content/kankotri";

type WeddingExperienceContextType = {
  musicOn: boolean;
  /** True once the guest has opened the entrance gate. */
  opened: boolean;
  startExperience: () => void;
  toggleMusic: () => void;
  lang: Lang;
  setLang: (lang: Lang) => void;
};

const WeddingExperienceContext =
  createContext<WeddingExperienceContextType | null>(null);

const LANG_KEY = "nishmay-lang";

export function WeddingExperienceProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [musicOn, setMusicOn] = useState(false);
  const [opened, setOpened] = useState(false);
  const [lang, setLangState] = useState<Lang>("en");

  // Whether the guest wants music, separate from whether it is playing right now
  const wantMusic = useRef(false);

  useEffect(() => {
    const audio = new Audio("/audio/wedding-theme.mp3");
    audio.loop = true;
    audio.volume = 0.35;
    // Nothing downloads until the guest opens the gate (play() fetches it).
    audio.preload = "none";
    audioRef.current = audio;

    // Keep the button honest if the OS / headphones pause or resume playback.
    const onPlay = () => setMusicOn(true);
    const onPause = () => setMusicOn(false);
    audio.addEventListener("play", onPlay);
    audio.addEventListener("pause", onPause);

    // Silence when the guest switches tab or locks the phone; resume on return.
    const onVisibility = () => {
      if (document.hidden) audio.pause();
      else if (wantMusic.current) void audio.play().catch(() => {});
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      audio.removeEventListener("play", onPlay);
      audio.removeEventListener("pause", onPause);
      audio.pause();
      audioRef.current = null;
    };
  }, []);

  useEffect(() => {
    const stored = window.localStorage.getItem(LANG_KEY);
    if (stored === "gu" || stored === "en") {
      // Restoring a saved preference after hydration.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setLangState(stored);
    }
  }, []);

  // The page stays lang="en": Gujarati strings are tagged individually by <Tx>,
  // so names and other Latin text keep their own typefaces.

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    window.localStorage.setItem(LANG_KEY, next);
  }, []);

  const play = useCallback(async () => {
    const audio = audioRef.current;
    if (!audio) return;
    wantMusic.current = true;
    try {
      await audio.play();
    } catch {
      wantMusic.current = false;
      setMusicOn(false);
    }
  }, []);

  const startExperience = useCallback(() => {
    setOpened(true);
    void play();
  }, [play]);

  const toggleMusic = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) {
      void play();
      return;
    }
    wantMusic.current = false;
    audio.pause();
  }, [play]);

  return (
    <WeddingExperienceContext.Provider
      value={{
        musicOn,
        opened,
        startExperience,
        toggleMusic,
        lang,
        setLang,
      }}
    >
      {/* Honour the OS reduced-motion setting for every animation */}
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </WeddingExperienceContext.Provider>
  );
}

export function useWeddingExperience() {
  const context = useContext(WeddingExperienceContext);
  if (!context) {
    throw new Error(
      "useWeddingExperience must be used inside WeddingExperienceProvider",
    );
  }
  return context;
}

/** Pick the current language's string. */
export function useT() {
  const { lang } = useWeddingExperience();
  return useCallback((value: L) => value[lang], [lang]);
}

/** Render a bilingual string, tagging Gujarati so the right font applies. */
export function Tx({ v, className }: { v: L; className?: string }) {
  const { lang } = useWeddingExperience();
  return (
    <span lang={lang === "gu" ? "gu" : undefined} className={className}>
      {v[lang]}
    </span>
  );
}
