import { useCallback, useEffect, useMemo, useRef, useState } from "react";

// Minimal typings to satisfy TS without external libs
declare global {
  interface Window {
    webkitSpeechRecognition?: any;
    SpeechRecognition?: any;
  }
}

export type PermissionState = "idle" | "granted" | "denied" | "prompt";

export interface UseSpeechRecognitionOptions {
  lang?: string;
  interimResults?: boolean;
  continuous?: boolean;
}

export function useSpeechRecognition(options: UseSpeechRecognitionOptions = {}) {
  const {
    lang: initialLang = "en-US",
    interimResults: initialInterim = true,
    continuous: initialContinuous = true,
  } = options;

  const recognitionRef = useRef<any | null>(null);
  const restartTimeoutRef = useRef<number | null>(null);
  const shouldRestartRef = useRef<boolean>(false);

  const [isAvailable, setIsAvailable] = useState<boolean>(false);
  const [permission, setPermission] = useState<PermissionState>("idle");
  const [listening, setListening] = useState<boolean>(false);
  const [lang, setLang] = useState<string>(initialLang);
  const [interimResults, setInterimResults] = useState<boolean>(initialInterim);
  const [continuous, setContinuous] = useState<boolean>(initialContinuous);
  const [transcript, setTranscript] = useState<string>("");
  const [interimTranscript, setInterimTranscript] = useState<string>("");
  const [error, setError] = useState<string | null>(null);

  const RecognitionCtor = useMemo(() => {
    if (typeof window === "undefined") return null;
    return window.SpeechRecognition || window.webkitSpeechRecognition || null;
  }, []);

  // Ask for mic permission proactively to give better UX
  const requestPermission = useCallback(async () => {
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setPermission("denied");
      return "denied" as const;
    }
    try {
      setPermission("prompt");
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((t) => t.stop());
      setPermission("granted");
      return "granted" as const;
    } catch {
      setPermission("denied");
      return "denied" as const;
    }
  }, []);

  useEffect(() => {
    setIsAvailable(!!RecognitionCtor);
  }, [RecognitionCtor]);

  // Initialize recognition instance whenever core settings change
  useEffect(() => {
    if (!RecognitionCtor) return;

    const rec = new RecognitionCtor();
    rec.lang = lang;
    rec.interimResults = interimResults;
    rec.continuous = continuous; // will auto-restart on end if true

    rec.onresult = (event: any) => {
      let finalText = "";
      let interimText = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        if (result.isFinal) {
          finalText += result[0].transcript;
        } else {
          interimText += result[0].transcript;
        }
      }
      if (finalText) {
        setTranscript((prev) => (prev ? prev + " " : "") + finalText.trim());
      }
      setInterimTranscript(interimText.trim());
    };

    rec.onerror = (e: any) => {
      const msg = e?.error || "unknown_error";
      setError(typeof msg === "string" ? msg : JSON.stringify(msg));
      // Some browsers emit 'no-speech' sporadically; auto-restart if still listening
      if (shouldRestartRef.current && (msg === "no-speech" || msg === "network")) {
        try { rec.stop(); } catch {}
        if (restartTimeoutRef.current) window.clearTimeout(restartTimeoutRef.current);
        restartTimeoutRef.current = window.setTimeout(() => {
          try { rec.start(); } catch {}
        }, 300);
      } else {
        setListening(false);
      }
    };

    rec.onend = () => {
      setInterimTranscript("");
      if (shouldRestartRef.current && continuous) {
        // Keep session alive
        try { rec.start(); } catch {}
      } else {
        setListening(false);
      }
    };

    recognitionRef.current = rec;

    return () => {
      if (restartTimeoutRef.current) window.clearTimeout(restartTimeoutRef.current);
      try { rec.onresult = null; rec.onerror = null; rec.onend = null; } catch {}
      try { rec.stop(); } catch {}
      recognitionRef.current = null;
    };
  }, [RecognitionCtor, lang, interimResults, continuous]);

  const start = useCallback(async () => {
    setError(null);
    if (!RecognitionCtor) {
      setIsAvailable(false);
      return false;
    }
    if (permission !== "granted") {
      const p = await requestPermission();
      if (p !== "granted") return false;
    }
    try {
      shouldRestartRef.current = true;
      recognitionRef.current?.start();
      setListening(true);
      return true;
    } catch (e: any) {
      setError(e?.message || "Failed to start recognition");
      setListening(false);
      return false;
    }
  }, [RecognitionCtor, permission, requestPermission]);

  const stop = useCallback(() => {
    shouldRestartRef.current = false;
    try { recognitionRef.current?.stop(); } catch {}
    setListening(false);
  }, []);

  const reset = useCallback(() => {
    setTranscript("");
    setInterimTranscript("");
    setError(null);
  }, []);

  return {
    // state
    isAvailable,
    permission,
    listening,
    lang,
    interimResults,
    continuous,
    transcript,
    interimTranscript,
    error,
    // controls
    start,
    stop,
    reset,
    setLang,
    setInterimResults,
    setContinuous,
    requestPermission,
  } as const;
}
