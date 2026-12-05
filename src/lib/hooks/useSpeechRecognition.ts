"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

export type SpeechLocale = "en-IN" | "hi-IN" | "bn-IN";

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: SpeechRecognitionResultEvent) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

interface SpeechRecognitionResultEvent {
  results: {
    length: number;
    [index: number]: {
      isFinal: boolean;
      [subIndex: number]: {
        transcript: string;
      };
    };
  };
}

function speechRecognitionConstructor():
  | (new () => SpeechRecognitionInstance)
  | undefined {
  if (typeof window === "undefined") return undefined;
  const win = window as unknown as {
    SpeechRecognition?: new () => SpeechRecognitionInstance;
    webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition;
}

const noopSubscribe = () => () => {};

/**
 * Speech support is a property of the browser environment, not component
 * state, so read it via useSyncExternalStore instead of an effect. The
 * server snapshot (true) keeps SSR output stable across hydration.
 */
function useSpeechSupported(): boolean {
  return useSyncExternalStore(
    noopSubscribe,
    () => speechRecognitionConstructor() !== undefined,
    () => true
  );
}

export interface SpeechRecognitionApi {
  isSupported: boolean;
  isListening: boolean;
  locale: SpeechLocale;
  setLocale: (locale: SpeechLocale) => void;
  toggle: () => void;
}

/**
 * Web Speech API wrapper for multilingual voice input.
 * Calls `onTranscript` with each finalized utterance; the caller
 * decides how to merge it into its text state.
 */
export function useSpeechRecognition(
  onTranscript: (spoken: string) => void
): SpeechRecognitionApi {
  const [locale, setLocale] = useState<SpeechLocale>("en-IN");
  const [isListening, setIsListening] = useState(false);
  const isSupported = useSpeechSupported();
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const onTranscriptRef = useRef(onTranscript);

  useEffect(() => {
    onTranscriptRef.current = onTranscript;
  }, [onTranscript]);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
    };
  }, []);

  const toggle = useCallback(() => {
    if (isListening) {
      recognitionRef.current?.stop();
      return;
    }

    const SpeechRec = speechRecognitionConstructor();
    if (!SpeechRec) return;

    const recognition = new SpeechRec();
    recognition.lang = locale;
    recognition.interimResults = false;
    recognition.continuous = false;

    recognition.onresult = (event) => {
      const transcripts: string[] = [];
      for (let i = 0; i < event.results.length; i++) {
        transcripts.push(event.results[i][0].transcript);
      }
      const spoken = transcripts.join(" ").trim();
      if (spoken) {
        onTranscriptRef.current(spoken);
      }
    };

    recognition.onerror = () => setIsListening(false);
    recognition.onend = () => setIsListening(false);

    recognitionRef.current = recognition;
    setIsListening(true);
    recognition.start();
  }, [isListening, locale]);

  return { isSupported, isListening, locale, setLocale, toggle };
}
