# Astra Kick

Ouvrir **index.html** dans un navigateur de bureau. Tout fonctionne hors ligne. Cliquer sur un écusson pour choisir le mode, les deux clubs, la difficulté et la durée. Par défaut, vous contrôlez la première équipe. Avec **V**, vous pouvez changer de vue à tout moment, sans relancer la partie. Le navigateur mémorise ce choix si le stockage local est disponible.

Pour regarder un match, ouvrir les réglages avec **Échap**, choisir **IA contre IA**, puis **Nouveau match**. Appuyer sur **Espace** pour donner le coup d’envoi. Les deux équipes jouent seules avec la même difficulté et redémarrent automatiquement après chaque but. Le triangle turquoise suit le porteur du ballon ou le destinataire de la passe.

- **Horizontale** — le terrain entier est visible. Vous attaquez vers la droite. Utilisez haut et bas pour viser les coins et donner de l’effet.
- **Verticale** — la vue initiale montre les deux ailes et suit le ballon. Vous attaquez vers le bas. Utilisez gauche et droite pour viser les coins et donner de l’effet. Sur la mini-carte, votre équipe est en blanc, votre joueur en turquoise et les adversaires en orange.

Les flèches suivent les directions de l’écran dans les deux vues. En difficulté facile, le pressing commence plus tard, ce qui laisse davantage de temps pour construire une attaque.

Pour construire au milieu, laissez un partenaire venir en soutien pendant qu’un attaquant prend la profondeur. **S** sans flèche privilégie une solution au sol et tient compte des risques d’interception. Pour revenir en arrière ou changer de côté, orientez la passe avec les flèches. Sur une aile, cherchez aussi la passe en retrait à l’entrée de la surface.

| Touche | Action |
| --- | --- |
| Espace | Donner le coup d’envoi. En possession, maintenir puis relâcher pour tirer. |
| Flèches | Se déplacer et orienter la passe. Les flèches transversales visent les coins au tir. |
| Flèches transversales après le tir | Courber la trajectoire pendant la première demi-seconde. |
| S | Passe à ras de terre. Sans flèche, le jeu choisit un partenaire. |
| E | Passe en profondeur dans la course du partenaire. Les flèches permettent de viser un appel. |
| D | Passe lobée. Depuis une aile en attaque, relâcher les flèches pour centrer vers la surface. |
| Maj | Sprinter. La jauge se recharge au repos ou en course normale. |
| A | Tacler en glissant. Sans flèche, le joueur vise le ballon. |
| Q | Passer à un autre défenseur. La sélection est aussi automatique. |
| Échap | Pause, reprise, nouveau match et réglages. |
| F / M | Plein écran / son. |

Le triangle turquoise repère le joueur contrôlé. Après une passe, le receveur se place automatiquement. Si votre gardien capte le ballon, utilisez S ou D pour relancer.

Sur l’aile, rentrez vers l’intérieur pour laisser un latéral ou un milieu vous dépasser le long de la touche. Servez-le avec **E** puis utilisez **D** sans flèche pour centrer. En défense, le pressing s’intensifie dans votre moitié de terrain. Le latéral du côté du ballon sort sur l’ailier pendant qu’un partenaire couvre l’axe.

Le chrono représente 90 minutes en une seule période, sans prolongations. Les contacts sur tacle glissé peuvent donner un coup franc ou un penalty selon leur emplacement. Il n’y a pas de cartons. Les remises en jeu et le placement des joueurs restent simplifiés.

### Finition et coups de pied arrêtés

Sur coup franc direct ou penalty, chargez le tir avec **Espace** et visez avec les flèches. Un mur se forme à proximité du but. Sur corner, les deux centraux montent dans la surface. Utilisez **D** pour centrer et frappez dès la réception d’un ballon haut pour tenter une tête. L’IA choisit entre la frappe et une combinaison sur coup franc.

Les relayeurs et les latéraux proposent des solutions sur les retraits. Le milieu défensif peut venir à l’entrée de la surface. L’IA tente des changements de direction en duel. La distance, la pression, la puissance et la finition influencent la précision. Les poteaux, la barre, les déviations et les arrêts repoussés peuvent remettre le ballon en jeu. Suivez les frappes pour profiter des secondes chances.

### Hors-jeu

Au départ d’une passe ou d’un tir, le moteur compare la position des pieds des attaquants à celle du ballon et de l’avant-dernier adversaire. Un joueur à hauteur ou dans son propre camp peut partir. Un joueur en position de hors-jeu est sanctionné s’il touche le ballon ou le dispute de près à un adversaire. La gêne visuelle du gardien n’est pas simulée. La réception directe d’une touche, d’un six mètres ou d’un corner est exemptée.

Pendant l’arrêt de jeu, les pointillés jaunes montrent la limite au départ du ballon et le point orange indique où se trouvait le joueur sanctionné. Le coup franc indirect se joue à l’endroit de son intervention. Utilisez **S**, **E** ou **D** pour remettre en jeu.

### Combinaisons offensives

L’IA choisit entre une attaque sur l’aile, un appel dans la profondeur et une construction par l’axe. L’avant-centre peut décrocher pour servir d’appui pendant qu’un ailier rentre entre deux défenseurs. Sur un une-deux, le premier passeur accélère dans un autre couloir. Si un adversaire coupe la ligne de passe, le joueur en appui peut choisir une autre solution.

## Simulations

Avec Node.js, lancer `node matches.cjs` depuis ce dossier pour simuler six rencontres et enregistrer les événements dans `simulations.json`. Le script utilise le moteur du jeu avec une graine fixe pour chaque rencontre. `node test.cjs` vérifie les commandes, les hors-jeux et le déroulement des matchs automatiques.

Le compteur de une-deux repère deux passes au sol entre les mêmes partenaires, avec une remise en moins de 0,75 seconde après réception et un gain de plus de 35 unités de terrain pour le premier passeur. Il inclut les enchaînements spontanés. Les événements `give` et `return` désignent les tentatives planifiées.

Pour exporter les neuf extraits de la série de 120 matchs, lancer `node film-match.cjs Astra-Kick-9-actions.mp4` avec le module `@napi-rs/canvas` et FFmpeg installés. Le script recharge les graines de `saison.json.gz` et vérifie le joueur, le camp, la position et l’instant de chaque prise de balle. Ces outils sont facultatifs pour jouer.

| Début | Action |
| --- | --- |
| 00:00 | Kane reprend après deux parades de Chevalier. |
| 00:09 | Morton se projette, reçoit le retrait et élimine son adversaire. |
| 00:17 | Kluivert marque de la tête sur corner. |
| 00:27 | Havertz marque sur coup franc direct. |
| 00:35 | Rogers et Palmer combinent en contre. |
| 00:44 | Mbappé reprend après le poteau. |
| 00:53 | Tchouaméni dévie le ballon dans son but. |
| 01:00 | Fernandes transforme un penalty. |
| 01:06 | Le latéral Cambiaso marque sur sa deuxième tentative. |

## Bilan des buts

Ouvrir **Astra-Kick-Comparatif.html** hors ligne pour comparer les deux versions et filtrer les nouveaux buts par poste, club, distance, dernière passe et type d’attaque. **Buteurs.csv** contient une ligne par but. Le répertoire `reference-120` conserve les résultats précédents. Le bilan vérifie que les clubs, le sens domicile/extérieur et les graines sont identiques.

Pour rejouer les 120 rencontres entre les 16 clubs, lancer `node saison.cjs` puis `node bilan.cjs`. La première commande crée `saison.json.gz` avec les événements et les graines. La deuxième vérifie les scores, classe les actions et génère le rapport, le CSV et `buts.json`. Le rapport précise les seuils employés. La colonne conduite mesure le déplacement à vol d’oiseau entre la dernière réception et le tir, en mètres estimés.

## Données

Les 16 clubs et les titulaires sont un instantané de fmastra. Les onze titulaires sont choisis selon leurs postes et leur niveau. La vitesse, les passes, les centres, la finition, la technique, les tacles et les réflexes influencent le jeu. Les maillots affichent les numéros du fichier source. Si un numéro manque ou est déjà attribué, le jeu utilise un numéro libre. Les joueurs sont dessinés en courbes et dégradés, dans les couleurs des tenues. Si le contraste est faible, le jeu applique une couleur de secours.

Pour réimporter les données avec Python 3, exécuter depuis ce dossier simplement

    python extract.py C:\V\repos\fmastra

Cette commande remplace teams.js et les écussons dans badges. Elle ne modifie pas fmastra.
