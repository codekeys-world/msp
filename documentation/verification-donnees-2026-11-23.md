# Vérification des données affichées — 23 novembre 2026

La revue confronte les appels et affichages Angular aux contrôleurs, DTO et calculs Java du projet. Elle couvre les listes, profils, fiches adhérents, cartes, délégations, journal d’audit et situations financières, ainsi que les messages de chargement et d’erreur.

## Corrections

- Validation des réponses paginées et des rapports financiers : une réponse incomplète déclenche une erreur au lieu d’être présentée comme une liste vide ou un montant nul.
- Réinitialisation des résultats lors du rechargement pour éviter d’afficher les anciennes données après une erreur. Annulation des requêtes précédentes pour les rapports et les dépenses.
- Les compteurs et montants inconnus affichent un tiret ; les véritables zéros restent affichés. Les genres, bénéficiaires et statuts absents ne sont plus déduits arbitrairement.
- Les statistiques du journal possèdent un état de chargement, une erreur et une relance. Leur portée globale est explicitée ; les filtres concernent la liste. Les périodes de sept et trente jours sont inclusives.
- Les délégations distinguent activation, période en cours, période future et période terminée. Les intitulés et compteurs indiquent la portée réelle des résultats chargés.
- Les sélecteurs de cartes et d’adjoints distinguent une erreur de chargement d’une recherche sans résultat.
- Les situations financières utilisent les montants renvoyés par le serveur et permettent la saisie d’une année. Un changement d’année efface le rapport précédent, y compris en cas d’échec. La situation des dépenses indique qu’elle inclut tous les statuts ; les frais de gestion indiquent les dépenses validées.
- L’export des adhérents correspond au DTO réellement renvoyé. Le backend ne fournissant pas les nombres de conjoints et d’enfants dans cet export, ces colonnes indiquent « Non communiqué ». Les dates de naissance sont conservées sans conversion de fuseau horaire.
- Les montants mentionnés dans les formulaires sociaux sont présentés comme des règles indicatives correspondant au code serveur ; le montant enregistré reste celui confirmé par le backend.
- Les messages du composant documentaire sont génériques et décrivent l’indisponibilité du contenu.
- Renforcement du contraste des boutons de relance dans les alertes d’erreur.

## Validation et limites

- 66 tests automatisés réussis dans 13 fichiers, dont les réponses vides/incomplètes, les véritables zéros, les erreurs de listes, les changements d’année et les statistiques du journal.
- Compilation de production réussie ; avertissement existant de dépréciation Sass `@import`.
- Contrôle navigateur réussi : 171 affichages en trois largeurs (360, 768 et 1440 pixels), sans anomalie détectée sur les critères contrôlés : erreurs JavaScript, débordements, liens internes, images, métadonnées et accessibilité automatisée sur mobile. Ouverture du menu mobile et disparition du bandeau après acceptation/refus également vérifiées. Le rapport détaillé est généré dans `msp_frontend/reports/ui-audit.json`.

Les tests utilisent des réponses API simulées. Les contrats et calculs ont été vérifiés dans le code backend ; les données présentes dans une base de production n’ont pas été interrogées. Les sélecteurs et listes limités à une page ne prétendent pas représenter l’intégralité des résultats.
