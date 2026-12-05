"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  AlertOctagon,
  ArrowLeft,
  CheckCircle2,
  Globe,
  MapPin,
  Mic,
  MicOff,
  PhoneCall,
  Send,
} from "lucide-react";
import { TRANSLATIONS, UILanguage } from "@/lib/i18n/translations";
import { TriageIncident, TriageResponseBody } from "@/lib/triage/types";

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
      [subIndex: number]: {
        transcript: string;
      };
    };
  };
}

const QUICK_SITUATIONS = [
  "Trapped in floodwater",
  "Need rescue boat",
  "Medical emergency / bleeding",
  "Elderly or children stranded",
  "Need food & drinking water",
];

export default function CitizenReportPage() {
  const [lang, setLang] = useState<UILanguage>("en");
  const t = TRANSLATIONS[lang];

  const [message, setMessage] = useState("");
  const [locationHint, setLocationHint] = useState("");
  const [speechLocale, setSpeechLocale] = useState<SpeechLocale>("en-IN");
  const [isListening, setIsListening] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submittedIncident, setSubmittedIncident] =
    useState<TriageIncident | null>(null);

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

  const toggleVoice = () => {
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
      const parts: string[] = [];
      for (let i = 0; i < event.results.length; i++) {
        parts.push(event.results[i][0].transcript);
      }
      const spoken = parts.join(" ").trim();
      if (spoken) {
        setMessage((prev) => (prev.trim() ? `${prev.trim()} ${spoken}` : spoken));
      }
    };
    recognition.onerror = () => setIsListening(false);
    recognition.onend = () => setIsListening(false);

    recognitionRef.current = recognition;
    setIsListening(true);
    recognition.start();
  };

  const appendQuickSituation = (phrase: string) => {
    setMessage((prev) => (prev.trim() ? `${prev.trim()}. ${phrase}` : phrase));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const combined = locationHint.trim()
      ? `${message.trim()} (Location: ${locationHint.trim()})`
      : message.trim();

    if (!combined) return;

    setIsSubmitting(true);
    setErrorMsg(null);

    try {
      const res = await fetch("/api/triage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: combined,
        }),
      });

      if (!res.ok) {
        throw new Error(`Submission failed (${res.status})`);
      }

      const data = (await res.json()) as TriageResponseBody;

      const latest = data.incidents[0] ?? null;
      setSubmittedIncident(latest);
      setMessage("");
      setLocationHint("");
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to submit SOS message"
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0d0d0f] text-[#f4f4f6] flex flex-col">
      {/* Prototype Notice Bar */}
      <div className="border-b border-amber-500/30 bg-amber-500/15 px-4 py-2.5 text-sm font-medium text-amber-200 flex items-center justify-center gap-2.5">
        <span className="h-2 w-2 rounded-full bg-amber-400 shrink-0" />
        <span>{t.disclaimerBanner}</span>
      </div>

      {/* Header */}
      <header className="border-b border-white/[0.08] bg-[#111113] px-4 sm:px-6 py-3.5">
        <div className="mx-auto max-w-3xl flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-red-500/30 bg-red-500/15 text-red-400">
              <AlertOctagon className="h-5 w-5" strokeWidth={1.5} />
            </div>
            <div>
              <h1 className="text-lg sm:text-xl font-semibold tracking-tight text-[#f4f4f6]">
                {t.appName}
              </h1>
              <p className="text-sm text-[#a1a1aa]">{t.citizenPortalLink}</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="inline-flex h-9 items-center rounded-lg border border-white/[0.08] bg-[#151518] p-0.5">
              <Globe className="h-4 w-4 text-[#a1a1aa] ml-2 mr-1" strokeWidth={1.5} />
              {(
                [
                  { code: "en", label: "EN" },
                  { code: "hi", label: "हिंदी" },
                  { code: "bn", label: "বাংলা" },
                ] as const
              ).map((item) => (
                <button
                  key={item.code}
                  type="button"
                  onClick={() => setLang(item.code)}
                  className={`h-8 rounded-md px-2.5 text-sm font-medium transition-colors ${
                    lang === item.code
                      ? "bg-blue-600 text-white"
                      : "text-[#a1a1aa] hover:text-[#f4f4f6]"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <Link
              href="/"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/[0.08] bg-[#1c1c20] px-3.5 text-sm font-medium text-[#f4f4f6] hover:bg-[#242429] transition-colors"
            >
              <ArrowLeft className="h-4 w-4 text-[#a1a1aa]" strokeWidth={1.5} />
              {t.backToControlRoom}
            </Link>
          </div>
        </div>
      </header>

      {/* Main Form Container */}
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 sm:px-6 py-8 space-y-4">
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3.5 flex items-start gap-3 text-sm text-red-200">
          <PhoneCall className="h-5 w-5 text-red-400 shrink-0 mt-0.5" strokeWidth={1.5} />
          <span>{t.realEmergencyNote}</span>
        </div>

        {submittedIncident ? (
          <section className="rounded-xl border border-emerald-500/35 bg-[#151518] p-6 space-y-4">
            <div className="flex items-center gap-2 text-emerald-300">
              <CheckCircle2 className="h-5 w-5" strokeWidth={1.5} />
              <h2 className="text-lg font-medium text-[#f4f4f6]">
                {t.citizenSubmittedTitle}
              </h2>
            </div>
            <p className="text-sm text-[#a1a1aa] leading-relaxed">
              {t.citizenSubmittedNote}
            </p>

            <div className="rounded-lg border border-white/[0.06] bg-[#0d0d0f] p-3.5 space-y-2 text-sm">
              <div>
                <span className="text-[#71717a]">Sanitized Message: </span>
                <span className="text-[#f4f4f6]">
                  &ldquo;{submittedIncident.masked_message}&rdquo;
                </span>
              </div>
              <div className="flex flex-wrap gap-4 tabular-nums">
                <span>
                  <span className="text-[#71717a]">Urgency: </span>
                  <span className="font-medium text-[#f4f4f6]">
                    {submittedIncident.urgency}
                  </span>
                </span>
                <span>
                  <span className="text-[#71717a]">Location: </span>
                  <span className="font-medium text-[#f4f4f6]">
                    {submittedIncident.location ?? t.locationUnknown}
                  </span>
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setSubmittedIncident(null)}
                className="h-10 rounded-lg bg-blue-600 px-4 text-sm font-medium text-white hover:bg-blue-500 transition-colors"
              >
                {t.citizenAnotherBtn}
              </button>
              <Link
                href="/"
                className="inline-flex h-10 items-center rounded-lg border border-white/[0.08] bg-[#1c1c20] px-4 text-sm font-medium text-[#f4f4f6] hover:bg-[#242429] transition-colors"
              >
                {t.backToControlRoom}
              </Link>
            </div>
          </section>
        ) : (
          <section className="rounded-xl border border-white/[0.08] bg-[#151518] p-6 space-y-5">
            <div>
              <h2 className="text-xl font-medium text-[#f4f4f6]">
                {t.citizenPageTitle}
              </h2>
              <p className="mt-1.5 text-sm text-[#a1a1aa]">
                {t.citizenPageSubtitle}
              </p>
            </div>

            {errorMsg && (
              <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-sm text-red-300">
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <textarea
                  rows={5}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder={t.citizenTextareaPlaceholder}
                  className="w-full resize-y rounded-lg border border-white/[0.08] bg-[#0d0d0f] p-3.5 text-base text-[#f4f4f6] placeholder-[#71717a] focus:border-blue-500/60 focus:outline-none"
                />
              </div>

              {/* Quick Tap Situations */}
              <div className="space-y-2">
                <span className="block text-sm font-medium text-[#a1a1aa]">
                  {t.citizenQuickTagsLabel}
                </span>
                <div className="flex flex-wrap gap-2">
                  {QUICK_SITUATIONS.map((phrase) => (
                    <button
                      key={phrase}
                      type="button"
                      onClick={() => appendQuickSituation(phrase)}
                      className="h-9 rounded-md border border-white/[0.08] bg-[#1c1c20] px-3 text-sm text-[#e4e4e7] hover:border-blue-500/40 hover:bg-[#242429] transition-colors"
                    >
                      + {phrase}
                    </button>
                  ))}
                </div>
              </div>

              {/* Optional Location Field */}
              <div>
                <label
                  htmlFor="citizen-location"
                  className="block text-sm font-medium text-[#a1a1aa] mb-1.5 flex items-center gap-1.5"
                >
                  <MapPin className="h-4 w-4 text-blue-400" strokeWidth={1.5} />
                  {t.citizenLocationLabel}
                </label>
                <input
                  id="citizen-location"
                  type="text"
                  value={locationHint}
                  onChange={(e) => setLocationHint(e.target.value)}
                  placeholder={t.citizenLocationPlaceholder}
                  className="h-10 w-full rounded-lg border border-white/[0.08] bg-[#0d0d0f] px-3.5 text-base text-[#f4f4f6] placeholder-[#71717a] focus:border-blue-500/60 focus:outline-none"
                />
              </div>

              {/* Voice Input Row */}
              <div className="flex flex-wrap items-center gap-2 rounded-lg border border-white/[0.08] bg-[#0d0d0f] p-3">
                <label
                  htmlFor="citizen-speech-locale"
                  className="text-sm text-[#a1a1aa]"
                >
                  {t.voiceLangLabel}
                </label>
                <select
                  id="citizen-speech-locale"
                  value={speechLocale}
                  onChange={(e) =>
                    setSpeechLocale(e.target.value as SpeechLocale)
                  }
                  className="h-9 rounded-md border border-white/[0.08] bg-[#151518] px-2.5 text-sm text-[#f4f4f6] focus:border-blue-500/60 focus:outline-none"
                >
                  <option value="en-IN">English (en-IN)</option>
                  <option value="hi-IN">हिन्दी (hi-IN)</option>
                  <option value="bn-IN">বাংলা (bn-IN)</option>
                </select>

                <button
                  type="button"
                  disabled={!speechSupported}
                  onClick={toggleVoice}
                  className={`ml-auto inline-flex h-9 items-center gap-1.5 rounded-md px-3.5 text-sm font-medium transition-colors ${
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

              <button
                type="submit"
                disabled={isSubmitting || !message.trim()}
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-red-600 px-4 text-base font-medium text-white hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-40 transition-colors"
              >
                <Send className="h-4 w-4" strokeWidth={1.5} />
                {isSubmitting ? t.processingBtn : t.citizenSubmitBtn}
              </button>
            </form>
          </section>
        )}
      </main>
    </div>
  );
}
