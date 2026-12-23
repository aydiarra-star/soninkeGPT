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
  };

  // Complete the visible application chrome without translating user messages or corpus records.
  const staticText = {
    "Nouvelle discussion": "New conversation",
    "Chargement…": "Loading…",
    "Langue des réponses": "Response language",
    "Voix": "Voice",
    "Entrée pour envoyer": "Press Enter to send",
    "Micro pour parler": "Use the microphone to speak",
    "Voix de référence uniquement": "Reference voice only",
    "Je vous écoute…": "I'm listening…",
    "Envoyer": "Send",
    "Assistant vocal": "Voice assistant",
    "Interaction vocale directe": "Direct voice interaction",
    "Parlez et obtenez la réponse en soninké attesté": "Speak and get a response using attested Soninke",
    "Dictez ou enregistrez votre voix en français ou en soninké. Chaque forme disponible est lue avec la voix de référence du corpus.": "Dictate or record your voice in French or Soninke. Every available form is played using the corpus reference voice.",
    "Capacités vocales": "Voice capabilities",
    "Parlez en soninké": "Speak Soninke",
    "Reconnaissance vocale et enregistrement direct": "Speech recognition and direct recording",
    "Traduisez instantanément": "Translate instantly",
    "Correspondances attestées dans l'ordre Soninké → Français": "Attested matches in Soninke → French order",
    "Traduction et parole instantanée": "Instant translation and speech",
    "Français ↔ Soninké": "French ↔ Soninke",
    "Expressions et dialogues rapides": "Quick expressions and dialogues",
    "Réponses issues du corpus uniquement": "Responses from the corpus only",
    "Présente-toi en soninké": "Introduce yourself in Soninke",
    "Traduis cette phrase": "Translate this sentence",
    "Corrige ma phrase": "Correct my sentence",
    "Conversation quotidienne": "Everyday conversation",
    "Lexique Audio": "Audio Dictionary",
    "Lecteur audio authentique": "Authentic audio player",
    "Voix de référence du corpus soninké": "Soninke corpus reference voice",
    "Écoutez un enregistrement vérifié du locuteur référent, sans aucune synthèse robotique.": "Listen to a verified recording by the reference speaker, with no synthetic voice.",
    "Apprenez la langue": "Learn the language",
    "Fiches lexicales classées et exemples attestés": "Organized vocabulary cards and attested examples",
    "Écoutez la prononciation authentique": "Listen to authentic pronunciation",
    "Enregistrements WAV validés du corpus": "Validated WAV recordings from the corpus",
    "Écoute guidée et apprentissage du vocabulaire": "Guided listening and vocabulary learning",
    "Lancer une leçon dans le chat": "Start a lesson in the chat",
    "Apprends-moi 5 mots": "Teach me 5 words",
    "Module d'écoute guidée": "Guided listening module",
    "Vocabulaire de la famille": "Family vocabulary",
    "Nombres et décompte": "Numbers and counting",
    "Dictionnaire et enregistrements": "Dictionary and recordings",
    "Nouveautés": "New additions",
    "À arbitrer": "Needs review",
    "Tout": "All",
    "Soninké": "Soninke",
    "Français": "French",
    "Audios": "Audio",
    "Favoris": "Favorites",
    "Enregistrer dans mes favoris": "Save to my favorites",
    "Proverbes, histoires, phrases & traductions": "Proverbs, stories, phrases & translations",
    "Traduction": "Translation",
    "Phrase": "Phrase",
    "Proverbe": "Proverb",
    "Histoire": "Story",
    "Sauvegarder": "Save",
    "Traductions": "Translations",
    "Phrases": "Phrases",
    "Proverbes": "Proverbs",
    "Histoires": "Stories",
    "Explorer la tradition orale": "Explore oral tradition",
    "Proverbes & récits du corpus": "Proverbs & stories from the corpus",
    "Donne-moi un proverbe": "Give me a proverb",
    "Raconte une histoire": "Tell me a story",
    "Académie Soninké": "Soninke Academy",
    "Apprendre progressivement avec les formes et les audios du corpus.": "Learn step by step using forms and audio from the corpus.",
    "Ma progression": "My progress",
    "Débutant": "Beginner",
    "Élémentaire": "Elementary",
    "Intermédiaire": "Intermediate",
    "Avancé": "Advanced",
    "Maîtrise": "Mastery",
    "Précédent": "Previous",
    "Suivant": "Next",
    "Vérifier mes acquis": "Check what I've learned",
    "Question suivante": "Next question",
    "Connais-toi toi-même · Histoire, mémoire et cultures soninkées": "Know yourself · Soninke history, memory and cultures",
    "Se connaître, c'est connaître sa mémoire.": "To know yourself is to know your memory.",
    "Mon parcours de découverte": "My discovery journey",
    "Mémoire orale": "Oral memory",
    "Culture & traditions": "Culture & traditions",
    "Aujourd'hui": "Today",
    "Rechercher dans An Dutu": "Search An Dutu",
    "Repères dans le temps": "Historical timeline",
    "Paramètres": "Settings",
    "Niveau d'apprentissage": "Learning level",
    "Voix et audio": "Voice and audio",
    "Lecture vocale automatique": "Automatic voice playback",
    "Apparence": "Appearance",
    "Clair": "Light",
    "Sombre": "Dark",
    "Système": "System",
    "Données": "Data",
    "Effacer": "Clear",
    "Qualité linguistique": "Language quality",
    "À propos": "About",
    "Supprimer la discussion": "Delete conversation",
    "Cette action est irréversible. Les favoris enregistrés ne sont pas supprimés.": "This action cannot be undone. Saved favorites will not be deleted.",
    "Annuler": "Cancel",
    "Supprimer": "Delete"
  };
  const originalStaticText = new WeakMap();

  const doc = root.document;
  const select = doc && doc.getElementById("response-language");
  const originalText = new WeakMap();
  const originalPlaceholder = new WeakMap();
  const originalAriaLabel = new WeakMap();
  function apply(language) {
    const english = language === "en";
    if (doc && doc.documentElement) doc.documentElement.lang = english ? "en" : "fr";
    if (doc && doc.title !== undefined) doc.title = english ? "SoninkeGPT — Soninke language voice assistant" : "SoninkeGPT — L'assistant vocal de la langue soninké";
    if (select) {
      select.value = english ? "en" : "fr";
      select.setAttribute("aria-label", english ? "Response language" : "Langue des réponses");
    }
    const messageInput = doc && doc.getElementById("message-input");
    if (messageInput) messageInput.setAttribute("placeholder", english
      ? "Write in French or Soninke…"
      : "Écrivez en français ou en soninké…");
    if (doc && typeof doc.querySelectorAll === "function") {
      // Translate exact, known interface strings across static panels. Chat messages and
      // corpus cards are deliberately excluded to preserve their original language.
      for (const element of doc.querySelectorAll("body *")) {
        if (element.children && element.children.length) continue;
        if (element.hasAttribute && element.hasAttribute("data-i18n")) continue;
        if (["INPUT", "TEXTAREA", "SELECT", "OPTION", "SCRIPT", "STYLE"].includes(element.tagName)) continue;
        if (element.closest && element.closest("#corpus-status, #messages-area, [data-preserve-language], .dictionary-entry, .lexicon-entry, .corpus-entry")) continue;
        const original = originalStaticText.has(element) ? originalStaticText.get(element) : element.textContent;
        const trimmed = String(original || "").trim();
        if (Object.prototype.hasOwnProperty.call(staticText, trimmed)) {
          if (!originalStaticText.has(element)) originalStaticText.set(element, original);
          const translated = english ? staticText[trimmed] : originalStaticText.get(element);
          if (element.textContent !== translated) element.textContent = translated;
        }
      }
      for (const element of doc.querySelectorAll("[data-i18n]")) {
        if (!originalText.has(element)) originalText.set(element, element.textContent);
        const value = translations[element.getAttribute("data-i18n")];
        const translatedText = english && value
          ? value
          : (!english
            ? (element.hasAttribute("data-i18n-fr") ? element.getAttribute("data-i18n-fr") : originalText.get(element))
            : null);
        if (translatedText !== null && element.textContent !== translatedText) {
          element.textContent = translatedText;
        }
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
  if (select) select.addEventListener("change", () => {
    const next = select.value === "en" ? "en" : "fr";
    language = next;
    try { localStorage.setItem(KEY, next); } catch {}
    apply(next);
  });
  // Some panels are rendered after startup; keep their interface labels in sync.
  if (doc && root.MutationObserver && doc.body) {
    const observer = new root.MutationObserver(() => apply(language));
    observer.observe(doc.body, { childList: true, subtree: true });
  }
  root.addEventListener("storage", (event) => {
    if (event && event.key === KEY) { language = event.newValue === "en" ? "en" : "fr"; apply(language); }
  });
})(window);
