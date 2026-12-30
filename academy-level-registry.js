/* Registre pédagogique séparé du lexique linguistique.
 * Seules les décisions explicitement validées par un référent sont actives.
 * Référencer l'identifiant stable d'une entrée existante et documenter
 * la justification du niveau ; ne pas recopier de mot ni de traduction.
 */
(function (root) {
  if (!root) return;
  root.SoninkeAcademyLevelRegistry = Object.freeze({
    version: 1,
    assignments: Object.freeze([])
  });
})(typeof globalThis !== "undefined" ? globalThis : this);
