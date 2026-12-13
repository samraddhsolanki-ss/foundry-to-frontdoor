import { act, renderHook, cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useAssistantVoice, type Recognition } from "@/hooks/use-assistant-voice";
import { languageInstruction, matchingVoice, assistantLanguages } from "@/lib/assistant-languages";

let active: Recognition;
class FakeRecognition implements Recognition {
  lang = ""; continuous = false; interimResults = false;
  onresult: Recognition["onresult"] = null;
  onerror: Recognition["onerror"] = null;
  onend: Recognition["onend"] = null;
  start = vi.fn(); stop = vi.fn(); abort = vi.fn();
  constructor() { active = this; }
}
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
function setup() {
  vi.stubGlobal("SpeechRecognition", FakeRecognition);
  const callback = vi.fn();
  return { callback, ...renderHook(() => useAssistantVoice(callback)) };
}
describe("Multilingual chatbot voice", () => {
  it("uses the chosen recognition language and preserves the draft for review", () => {
    const { result, callback } = setup();
    act(() => result.current.startListening("hi-IN", "My question:"));
    expect(active.lang).toBe("hi-IN");
    act(() => active.onresult?.({ results: [{ isFinal: true, 0: { transcript: "आज की रिपोर्ट" } }] }));
    expect(callback).toHaveBeenCalledWith("My question: आज की रिपोर्ट");
    expect(result.current.listening).toBe(true);
    act(() => result.current.finishListening());
    expect(active.stop).toHaveBeenCalledOnce();
    act(() => active.onend?.());
    expect(result.current.listening).toBe(false);
  });
  it("releases the microphone and detaches callbacks on unmount", () => {
    const { result, unmount } = setup();
    act(() => result.current.startListening("ta-IN", ""));
    unmount();
    expect(active.abort).toHaveBeenCalledOnce();
    expect(active.onresult).toBeNull();
  });
  it("explains denied permission and returns to typed mode", () => {
    const { result } = setup();
    act(() => result.current.startListening("en-IN", ""));
    act(() => active.onerror?.({ error: "not-allowed" }));
    expect(result.current.listening).toBe(false);
    expect(result.current.notice).toContain("Microphone access was denied");
    expect(active.abort).toHaveBeenCalledOnce();
  });
  it("never speaks a selected language using an unrelated voice", () => {
    expect(matchingVoice([{ lang: "en-US" }], "hi-IN")).toBeUndefined();
    expect(matchingVoice([{ lang: "hi_IN" }], "hi-IN")?.lang).toBe("hi_IN");
    expect(matchingVoice([{ lang: "ta-SG" }], "ta-IN")?.lang).toBe("ta-SG");
  });
  it("keeps text available when there is no installed voice for the language", () => {
    const speak = vi.fn();
    vi.stubGlobal("speechSynthesis", { cancel: vi.fn(), speak, getVoices: () => [{ lang: "en-US" }] });
    vi.stubGlobal("SpeechSynthesisUtterance", class {});
    const { result } = setup();
    act(() => result.current.speak("नमस्ते", "hi-IN", 1));
    expect(speak).not.toHaveBeenCalled();
    expect(result.current.speaking).toBeNull();
    expect(result.current.notice).toContain("No voice for this language");
  });
  it.each(assistantLanguages)("instructs AI to use $name without removing safety rules", (language) => {
    expect(languageInstruction(language.code)).toContain(language.name);
    expect(languageInstruction(language.code)).toContain("native script");
    expect(languageInstruction(language.code)).toContain("safety rules unchanged");
  });
  it("keeps browser speech off until requested and cancels playback on leaving", () => {
    const cancel = vi.fn(); const speak = vi.fn();
    vi.stubGlobal("speechSynthesis", { cancel, speak, getVoices: () => [{ lang: "hi-IN" }] });
    vi.stubGlobal("SpeechSynthesisUtterance", class { constructor(public text: string) {} });
    const { result, unmount } = setup();
    expect(speak).not.toHaveBeenCalled();
    act(() => result.current.speak("नमस्ते", "hi-IN", 1));
    expect(speak).toHaveBeenCalledOnce();
    expect(speak.mock.calls[0]?.[0].lang).toBe("hi-IN");
    expect(result.current.speaking).toBe(1);
    unmount();
    expect(cancel).toHaveBeenCalled();
  });
});
