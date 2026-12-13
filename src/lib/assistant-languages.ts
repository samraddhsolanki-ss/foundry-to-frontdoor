export const assistantLanguages = [
  { code: "en-IN", name: "English", unavailable: "The AI assistant is unavailable. Please try again later." },
  { code: "hi-IN", name: "हिन्दी (Hindi)", unavailable: "AI सहायक अभी उपलब्ध नहीं है। कृपया बाद में फिर कोशिश करें।" },
  { code: "bn-IN", name: "বাংলা (Bengali)", unavailable: "AI সহায়ক এখন উপলব্ধ নেই। পরে আবার চেষ্টা করুন।" },
  { code: "gu-IN", name: "ગુજરાતી (Gujarati)", unavailable: "AI સહાયક અત્યારે ઉપલબ્ધ નથી. કૃપા કરીને પછી ફરી પ્રયાસ કરો." },
  { code: "mr-IN", name: "मराठी (Marathi)", unavailable: "AI सहाय्यक सध्या उपलब्ध नाही. कृपया नंतर पुन्हा प्रयत्न करा." },
  { code: "ta-IN", name: "தமிழ் (Tamil)", unavailable: "AI உதவியாளர் இப்போது கிடைக்கவில்லை. பின்னர் மீண்டும் முயற்சிக்கவும்." },
  { code: "te-IN", name: "తెలుగు (Telugu)", unavailable: "AI సహాయకుడు ప్రస్తుతం అందుబాటులో లేడు. దయచేసి తర్వాత మళ్లీ ప్రయత్నించండి." },
  { code: "kn-IN", name: "ಕನ್ನಡ (Kannada)", unavailable: "AI ಸಹಾಯಕ ಈಗ ಲಭ್ಯವಿಲ್ಲ. ದಯವಿಟ್ಟು ನಂತರ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ." },
  { code: "ml-IN", name: "മലയാളം (Malayalam)", unavailable: "AI സഹായി ഇപ്പോൾ ലഭ്യമല്ല. ദയവായി പിന്നീട് വീണ്ടും ശ്രമിക്കുക." },
  { code: "pa-IN", name: "ਪੰਜਾਬੀ (Punjabi)", unavailable: "AI ਸਹਾਇਕ ਇਸ ਵੇਲੇ ਉਪਲਬਧ ਨਹੀਂ ਹੈ। ਕਿਰਪਾ ਕਰਕੇ ਬਾਅਦ ਵਿੱਚ ਦੁਬਾਰਾ ਕੋਸ਼ਿਸ਼ ਕਰੋ।" },
] as const;
export type AssistantLanguage = typeof assistantLanguages[number]["code"];
export const languageCodes = assistantLanguages.map((language) => language.code);
export function getAssistantLanguage(code: AssistantLanguage) {
  return assistantLanguages.find((language) => language.code === code) ?? assistantLanguages[0];
}
export function languageInstruction(code: AssistantLanguage) {
  return `Reply in ${getAssistantLanguage(code).name}, using its native script. The selected reply language applies even when the question is in another language. Keep the hydration safety rules unchanged.`;
}
export function matchingVoice<T extends { lang: string }>(voices: T[], language: string): T | undefined {
  const normalise = (value: string) => value.toLowerCase().replaceAll("_", "-");
  return voices.find((voice) => normalise(voice.lang) === normalise(language))
    ?? voices.find((voice) => normalise(voice.lang).split("-")[0] === normalise(language).split("-")[0]);
}
