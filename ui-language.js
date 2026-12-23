/* SoninkeGPT core interface language. The response-language setting is shared.
 * This module only translates explicitly marked interface labels; corpus/chat content is untouched.
 */
(function initCoreUiLanguage(root) {
  "use strict";
  const KEY = "soninkegpt_response_language";
  const translations = {
    "brand.tagline": "Soninke language & voice",
    "chat.new": "New conversation",
    "nav.menu": "Menu",
    "nav.voice": "Voice assistant",
    "nav.voice.short": "Voice",
    "nav.academy": "Soninke Academy",
    "nav.dictionary": "Audio Dictionary",
    "nav.favorites": "Favorites",
    "nav.settings": "Settings",
    "nav.history": "Conversations",
    "search.placeholder": "Search conversations…",
    "footer.community": "Community project for preserving the Soninke language",
    "welcome.title": "Welcome to SoninkeGPT",
    "welcome.subtitle": "Your Soninke language voice assistant. Speak, listen and learn: each word is pronounced using the corpus reference voice.",
    "voice.listening": "I'm listening…",
    "action.send": "Send",
    "action.cancel": "Cancel",
    "action.speak": "Speak",
    "action.translate": "Translate",
    "input.enterSend": "Press Enter to send",
    "input.micSpeak": "Use the microphone to speak",
    "input.referenceVoice": "Reference voice only",
    "dictionary.new": "New",
    "dictionary.review": "Review",
    "dictionary.all": "All",
    "dictionary.soninke": "Soninke",
    "dictionary.french": "French",
    "dictionary.audio": "Audio",

    "academy.title": "Soninke Academy",
    "academy.intro": "Learn step by step using forms and audio from the corpus.",
    "academy.progress": "My progress",
    "academy.levelLabel": "Learning pathway level",
    "academy.beginner": "Beginner",
    "academy.elementary": "Elementary",
    "academy.intermediate": "Intermediate",
    "academy.advanced": "Advanced",
    "academy.mastery": "Mastery",
    "academy.note": "Lessons follow grammatical categories and the complexity of attested expressions. Progress remains provisional until reviewed by the language reference.",
    "academy.previous": "Previous",
    "academy.lesson": "Lesson 1",
    "academy.next": "Next",
    "academy.checkProgress": "Check what I've learned",
    "academy.nextQuestion": "Next question",
    "settings.title": "Settings",
    "settings.learningLevel": "Learning level",
    "settings.beginner": "Beginner",
    "settings.voiceAudio": "Voice and audio",
    "settings.autoVoice": "Automatic voice playback",
    "settings.autoVoiceDesc": "Automatically play the Soninke forms in answers using the reference voice.",
    "settings.testVoice": "Test the reference voice",
    "settings.referenceVoiceInfo": "All audio content uses the corpus reference voice. No browser-generated voice is used.",
    "settings.appearance": "Appearance",
    "settings.light": "Light",
    "settings.dark": "Dark",
    "settings.system": "System",
    "settings.data": "Data",
    "settings.localData": "Conversations and favorites remain on this device.",
    "settings.clear": "Clear",
    "settings.languageQuality": "Language quality",
    "settings.languageQualityDesc": "SoninkeGPT only displays forms attested in the Soninke corpus. Unverified forms are clearly marked and never invented. Forms from other languages are excluded.",
    "settings.about": "About",
    "settings.aboutDesc": "SoninkeGPT is a community project dedicated to preserving and passing on the Soninke language. The corpus contains ";
  };
  const doc = root.document;
  const select = doc && doc.getElementById("response-language");
  const originalText = new WeakMap();
  const originalPlaceholder = new WeakMap();
  const originalAriaLabel = new WeakMap();
  function apply(language) {
    const english = language === "en";
    if (doc && doc.documentElement) doc.documentElement.lang = english ? "en" : "fr";
    if (doc && typeof doc.querySelectorAll === "function") {
      for (const element of doc.querySelectorAll("[data-i18n]")) {
        if (!originalText.has(element)) originalText.set(element, element.textContent);
        const value = translations[element.getAttribute("data-i18n")];
        if (english && value) element.textContent = value;
        else if (!english) element.textContent = element.hasAttribute("data-i18n-fr") ? element.getAttribute("data-i18n-fr") : originalText.get(element);
      }
      for (const element of doc.querySelectorAll("[data-i18n-placeholder]")) {
        if (!originalPlaceholder.has(element)) originalPlaceholder.set(element, element.getAttribute("placeholder") || "");
        const key = element.getAttribute("data-i18n-placeholder");
        if (english && translations[key]) element.setAttribute("placeholder", translations[key]);
        else if (!english) element.setAttribute("placeholder", originalPlaceholder.get(element));
      }
      for (const element of doc.querySelectorAll("[data-i18n-aria-label]")) {
        if (!originalAriaLabel.has(element)) originalAriaLabel.set(element, element.getAttribute("aria-label") || "");
        const key = element.getAttribute("data-i18n-aria-label");
        if (english && translations[key]) element.setAttribute("aria-label", translations[key]);
        else if (!english) element.setAttribute("aria-label", originalAriaLabel.get(element));
      }
    }
  }
  let language = "fr";
  try { language = localStorage.getItem(KEY) === "en" ? "en" : "fr"; } catch {}
  apply(language);
  if (select) select.addEventListener("change", () => apply(select.value === "en" ? "en" : "fr"));
  root.addEventListener("storage", (event) => {
    if (event && event.key === KEY) apply(event.newValue === "en" ? "en" : "fr");
  });
})(window);
