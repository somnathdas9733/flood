"use client";

import { useEffect, useRef, useState } from "react";
import {
  Mic,
  MicOff,
  Send,
  Trash2,
  Radio,
} from "lucide-react";
import { UITranslations } from "@/lib/i18n/translations";

interface IngestionPanelProps {
  t: UITranslations;
  isProcessing: boolean;
  onSubmitMessages: (messages: string[]) => Promise<void>;
  onClearQueue: () => void;
}

type SpeechLocale = "en-IN" | "hi-IN" | "bn-IN";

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

export default function IngestionPanel({
  t,
  isProcessing,
  onSubmitMessages,
  onClearQueue,
}: IngestionPanelProps) {
  const [text, setText] = useState("");
  const [speechLocale, setSpeechLocale] = useState<SpeechLocale>("en-IN");
  const [isListening, setIsListening] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(true);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  useEffect(() => {
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    if (!win.SpeechRecognition && !win.webkitSpeechRecognition) {
      setSpeechSupported(false);
    }
    return () => {
      recognitionRef.current?.stop();
    };
  }, []);

  const toggleVoiceInput = () => {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      setSpeechSupported(false);
      return;
    }

    const recognition = new SpeechRec();
    recognition.lang = speechLocale;
    recognition.interimResults = false;
    recognition.continuous = false;

    recognition.onresult = (event: SpeechRecognitionResultEvent) => {
      const transcripts: string[] = [];
      for (let i = 0; i < event.results.length; i++) {
        transcripts.push(event.results[i][0].transcript);
      }
      const spoken = transcripts.join(" ").trim();
      if (spoken) {
        setText((prev) => (prev.trim() ? `${prev.trim()}\n${spoken}` : spoken));
      }
    };

    recognition.onerror = () => {
      setIsListening(false);
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = recognition;
    setIsListening(true);
    recognition.start();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const lines = text
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);
    if (lines.length === 0) return;

    await onSubmitMessages(lines);
    setText("");
  };

  return (
    <section className="flex flex-col gap-4 rounded-xl border border-white/[0.08] bg-[#151518] p-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-base font-medium text-[#f4f4f6] flex items-center gap-2">
          <Radio className="h-4 w-4 text-blue-400" strokeWidth={1.5} />
          {t.ingestionTitle}
        </h2>
        <button
          type="button"
          onClick={onClearQueue}
          className="inline-flex h-8 items-center gap-1.5 rounded-md border border-white/[0.08] bg-[#1c1c20] px-2.5 text-sm font-medium text-[#a1a1aa] hover:bg-[#242429] hover:text-[#f4f4f6] transition-colors"
        >
          <Trash2 className="h-4 w-4" strokeWidth={1.5} />
          {t.clearQueueBtn}
        </button>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <textarea
          rows={6}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={t.ingestionPlaceholder}
          className="w-full resize-y rounded-lg border border-white/[0.08] bg-[#0d0d0f] p-3 text-base text-[#f4f4f6] placeholder-[#71717a] focus:border-blue-500/60 focus:outline-none"
        />
        <p className="text-sm text-[#a1a1aa]">{t.bulkHint}</p>

        {/* Voice Controls */}
        <div className="flex flex-wrap items-center gap-2 rounded-lg border border-white/[0.08] bg-[#0d0d0f] p-2.5">
          <label className="text-sm text-[#a1a1aa]" htmlFor="speech-locale">
            {t.voiceLangLabel}
          </label>
          <select
            id="speech-locale"
            value={speechLocale}
            onChange={(e) => setSpeechLocale(e.target.value as SpeechLocale)}
            className="h-9 rounded-md border border-white/[0.08] bg-[#151518] px-2.5 text-sm text-[#f4f4f6] focus:border-blue-500/60 focus:outline-none"
          >
            <option value="en-IN">English (en-IN)</option>
            <option value="hi-IN">हिन्दी (hi-IN)</option>
            <option value="bn-IN">বাংলা (bn-IN)</option>
          </select>

          <button
            type="button"
            disabled={!speechSupported}
            onClick={toggleVoiceInput}
            className={`ml-auto inline-flex h-9 items-center gap-1.5 rounded-md px-3 text-sm font-medium transition-colors ${
              isListening
                ? "bg-red-600 text-white hover:bg-red-500"
                : "border border-white/[0.08] bg-[#1c1c20] text-[#f4f4f6] hover:bg-[#242429] disabled:opacity-40"
            }`}
          >
            {isListening ? (
              <>
                <MicOff className="h-4 w-4" strokeWidth={1.5} />
                {t.voiceStop}
              </>
            ) : (
              <>
                <Mic className="h-4 w-4 text-blue-400" strokeWidth={1.5} />
                {t.voiceStart}
              </>
            )}
          </button>
        </div>

        {!speechSupported && (
          <p className="text-sm text-amber-400">{t.voiceUnsupported}</p>
        )}

        <button
          type="submit"
          disabled={isProcessing || !text.trim()}
          className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 text-base font-medium text-white hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-40 transition-colors"
        >
          <Send className="h-4 w-4" strokeWidth={1.5} />
          {isProcessing ? t.processingBtn : t.submitBtn}
        </button>
      </form>
    </section>
  );
}
