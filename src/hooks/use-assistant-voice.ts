import { useEffect, useRef, useState } from "react";
import { matchingVoice, type AssistantLanguage } from "@/lib/assistant-languages";

type RecognitionResult = { isFinal: boolean; 0: { transcript: string } };
export type Recognition = {
  lang: string; continuous: boolean; interimResults: boolean;
  onresult: ((event: { results: ArrayLike<RecognitionResult> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void; stop: () => void; abort: () => void;
};
type SpeechWindow = Window & { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };

export function useAssistantVoice(onTranscript: (text: string) => void) {
  const [canListen, setCanListen] = useState(false);
  const [canSpeak, setCanSpeak] = useState(false);
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState<number | null>(null);
  const [notice, setNotice] = useState("");
  const recognition = useRef<Recognition | null>(null);
  const utterance = useRef<SpeechSynthesisUtterance | null>(null);
  const transcript = useRef(onTranscript);
  transcript.current = onTranscript;

  function cancelListening() {
    const active = recognition.current;
    recognition.current = null;
    if (active) { active.onresult = null; active.onerror = null; active.onend = null; active.abort(); }
    setListening(false);
  }
  function stopSpeaking() {
    if (utterance.current) { utterance.current.onend = null; utterance.current.onerror = null; }
    utterance.current = null;
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    setSpeaking(null);
  }
  useEffect(() => {
    const browser = window as SpeechWindow;
    setCanListen(Boolean(browser.SpeechRecognition ?? browser.webkitSpeechRecognition));
    setCanSpeak("speechSynthesis" in window && "SpeechSynthesisUtterance" in window);
    return () => {
      const active = recognition.current;
      if (active) { active.onresult = null; active.onerror = null; active.onend = null; active.abort(); }
      if (utterance.current) { utterance.current.onend = null; utterance.current.onerror = null; window.speechSynthesis.cancel(); }
    };
  }, []);

  function startListening(language: AssistantLanguage, draft: string) {
    if (recognition.current) return;
    stopSpeaking(); setNotice("");
    const browser = window as SpeechWindow;
    const Constructor = browser.SpeechRecognition ?? browser.webkitSpeechRecognition;
    if (!Constructor) { setNotice("Voice input is unavailable in this browser. You can still type your message."); return; }
    const active = new Constructor();
    recognition.current = active;
    active.lang = language; active.continuous = false; active.interimResults = true;
    active.onresult = (event) => {
      const words = Array.from(event.results).map((result) => result[0].transcript).join(" ").trim();
      transcript.current(`${draft.trim()}${draft.trim() && words ? " " : ""}${words}`.slice(0, 500));
    };
    active.onerror = (event) => {
      setNotice(event.error === "not-allowed" || event.error === "service-not-allowed"
        ? "Microphone access was denied. Allow it in your browser settings, or type your message."
        : event.error === "no-speech" ? "No speech was detected. Try again or type your message."
        : event.error === "language-not-supported" ? "Voice input does not support this language in your browser. Please type instead."
        : "Voice input could not connect. Try again or type your message.");
      cancelListening();
    };
    active.onend = () => { if (recognition.current === active) { recognition.current = null; setListening(false); } };
    try { active.start(); setListening(true); }
    catch { cancelListening(); setNotice("Microphone could not start. Try again or type your message."); }
  }
  function finishListening() { recognition.current?.stop(); }
  function speak(text: string, language: AssistantLanguage, id: number) {
    cancelListening(); stopSpeaking(); setNotice("");
    if (!("speechSynthesis" in window) || !("SpeechSynthesisUtterance" in window)) {
      setNotice("Spoken replies are unavailable in this browser."); return;
    }
    const voice = matchingVoice(window.speechSynthesis.getVoices(), language);
    if (!voice) { setNotice("No voice for this language is installed yet. Add a matching voice in your device’s speech settings, then try again."); return; }
    const speech = new SpeechSynthesisUtterance(text);
    speech.lang = language; speech.voice = voice;
    speech.onend = () => { if (utterance.current === speech) { utterance.current = null; setSpeaking(null); } };
    speech.onerror = () => { if (utterance.current === speech) { utterance.current = null; setSpeaking(null); setNotice("Playback failed. Please try again."); } };
    utterance.current = speech; setSpeaking(id);
    try { window.speechSynthesis.speak(speech); }
    catch { stopSpeaking(); setNotice("Playback failed. Please try again."); }
  }
  return { canListen, canSpeak, listening, speaking, notice, startListening, finishListening, cancelListening, speak, stopSpeaking };
}
