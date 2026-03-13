import { useState, useEffect, useRef, useCallback } from 'react';

interface UseSpeechRecognitionOptions {
  lang: string;
  onResult: (transcript: string, isFinal: boolean) => void;
  onError: (error: string) => void;
}

interface UseSpeechRecognitionReturn {
  isListening: boolean;
  isSupported: boolean;
  interimTranscript: string;
  startListening: () => void;
  stopListening: () => void;
  toggleListening: () => void;
}

const BCP47_MAP: Record<string, string> = {
  en: 'en-US',
  ta: 'ta-IN',
  zh: 'zh-CN',
};

const ERROR_MESSAGES: Record<string, Record<string, string>> = {
  en: {
    'no-speech': 'No speech detected',
    'audio-capture': 'Microphone not found',
    'not-allowed': 'Microphone permission denied',
    network: 'Network error during recognition',
  },
  ta: {
    'no-speech': 'பேச்சு கண்டறியப்படவில்லை',
    'audio-capture': 'மைக்ரோஃபோன் கிடைக்கவில்லை',
    'not-allowed': 'மைக்ரோஃபோன் அனுமதி மறுக்கப்பட்டது',
    network: 'நெட்வொர்க் பிழை',
  },
  zh: {
    'no-speech': '未检测到语音',
    'audio-capture': '找不到麦克风',
    'not-allowed': '麦克风权限被拒绝',
    network: '识别过程中网络错误',
  },
};

declare global {
  interface Window {
    SpeechRecognition: typeof SpeechRecognition;
    webkitSpeechRecognition: typeof SpeechRecognition;
  }
}

const SpeechRecognitionAPI =
  typeof window !== 'undefined'
    ? window.SpeechRecognition || window.webkitSpeechRecognition
    : null;

export function useSpeechRecognition({
  lang,
  onResult,
  onError,
}: UseSpeechRecognitionOptions): UseSpeechRecognitionReturn {
  const isSupported = !!SpeechRecognitionAPI;
  const [isListening, setIsListening] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState('');
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const langRef = useRef(lang);
  const shouldBeListeningRef = useRef(false);

  // Store callbacks in refs — prevents createRecognition from rebuilding on every render
  const onResultRef = useRef(onResult);
  const onErrorRef = useRef(onError);
  onResultRef.current = onResult;
  onErrorRef.current = onError;

  // keep lang ref current for callbacks
  useEffect(() => {
    langRef.current = lang;
  }, [lang]);

  // Empty deps — handlers use refs so recognition only rebuilds on lang change
  const createRecognition = useCallback(() => {
    if (!SpeechRecognitionAPI) return null;
    const recognition = new SpeechRecognitionAPI();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = BCP47_MAP[langRef.current] ?? 'en-US';

    recognition.onresult = (event: SpeechRecognitionEvent) => {
      const last = event.results[event.results.length - 1];
      const transcript = last[0].transcript;
      const isFinal = last.isFinal;
      if (!isFinal) {
        setInterimTranscript(transcript);
      } else {
        shouldBeListeningRef.current = false;
        recognition.stop();
      }
      onResultRef.current(transcript, isFinal);
    };

    recognition.onend = () => {
      if (shouldBeListeningRef.current) {
        // Unexpected end (silence timeout, network blip) — restart
        try { recognition.start(); } catch {}
      } else {
        setIsListening(false);
        setInterimTranscript('');
      }
    };

    recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
      shouldBeListeningRef.current = false;
      setIsListening(false);
      setInterimTranscript('');
      const currentLang = langRef.current;
      const messages = ERROR_MESSAGES[currentLang] ?? ERROR_MESSAGES['en'];
      const message = messages[event.error] ?? messages['no-speech'];
      onErrorRef.current(message);
    };

    return recognition;
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Recreate recognition when lang changes
  useEffect(() => {
    if (recognitionRef.current) {
      shouldBeListeningRef.current = false;
      try { recognitionRef.current.abort(); } catch {}
      setIsListening(false);
      setInterimTranscript('');
    }
    recognitionRef.current = createRecognition();
  }, [lang, createRecognition]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      shouldBeListeningRef.current = false;
      if (recognitionRef.current) {
        try { recognitionRef.current.abort(); } catch {}
      }
    };
  }, []);

  const startListening = useCallback(() => {
    if (!isSupported) return;
    if (!recognitionRef.current) {
      recognitionRef.current = createRecognition();
    }
    if (!recognitionRef.current) return;
    recognitionRef.current.lang = BCP47_MAP[langRef.current] ?? 'en-US';
    shouldBeListeningRef.current = true;
    try {
      recognitionRef.current.start();
      setIsListening(true);
      setInterimTranscript('');
    } catch {
      shouldBeListeningRef.current = false;
    }
  }, [isSupported, createRecognition]);

  const stopListening = useCallback(() => {
    if (!isSupported || !recognitionRef.current) return;
    shouldBeListeningRef.current = false;
    try { recognitionRef.current.stop(); } catch {}
    setIsListening(false);
    setInterimTranscript('');
  }, [isSupported]);

  const toggleListening = useCallback(() => {
    if (isListening) stopListening();
    else startListening();
  }, [isListening, startListening, stopListening]);

  return { isListening, isSupported, interimTranscript, startListening, stopListening, toggleListening };
}
