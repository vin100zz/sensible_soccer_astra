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

Le chrono représente 90 minutes en une seule période. Les touches, six mètres et corners sont simplifiés. Le jeu ne simule ni les fautes de contact ni les prolongations.

### Hors-jeu

Au départ d’une passe ou d’un tir, le moteur compare la position des pieds des attaquants à celle du ballon et de l’avant-dernier adversaire. Un joueur à hauteur ou dans son propre camp peut partir. Un joueur en position de hors-jeu est sanctionné s’il touche le ballon ou le dispute de près à un adversaire. La gêne visuelle du gardien n’est pas simulée. La réception directe d’une touche, d’un six mètres ou d’un corner est exemptée.

Pendant l’arrêt de jeu, les pointillés jaunes montrent la limite au départ du ballon et le point orange indique où se trouvait le joueur sanctionné. Le coup franc indirect se joue à l’endroit de son intervention. Utilisez **S**, **E** ou **D** pour remettre en jeu.

## Simulations

Avec Node.js, lancer `node matches.cjs` depuis ce dossier pour simuler six rencontres et enregistrer les événements dans `simulations.json`. Le script utilise le moteur du jeu avec une graine fixe pour chaque rencontre. `node test.cjs` vérifie les commandes, les hors-jeux et le déroulement des matchs automatiques.

Pour exporter les cinq extraits après la simulation, lancer `node film-match.cjs Astra-Kick-Courses.mp4` avec le module `@napi-rs/canvas` et FFmpeg installés. Le script utilise les repères de cette version du moteur. Il vérifie que les prises de balle correspondent à celles du match enregistré. Ces outils sont facultatifs pour jouer.

| Début | Action |
| --- | --- |
| 00:00 | Liverpool combine dans l’axe avant le centre de Szoboszlai pour Isak. |
| 00:15 | Tchouaméni coupe la trajectoire du centre de Raphinha. |
| 00:27 | Dembélé part trop tôt sur le débordement d’Hakimi. |
| 00:41 | Laimer intervient deux fois face à Nwaneri. |
| 00:50 | Stones dédouble et trouve Thuram pour la finition. |

## Données

Les 16 clubs et les titulaires sont un instantané de fmastra. Les onze titulaires sont choisis selon leurs postes et leur niveau. La vitesse, les passes, les centres, la finition, la technique, les tacles et les réflexes influencent le jeu. Les maillots affichent les numéros du fichier source. Si un numéro manque ou est déjà attribué, le jeu utilise un numéro libre. Les joueurs sont dessinés en courbes et dégradés, dans les couleurs des tenues. Si le contraste est faible, le jeu applique une couleur de secours.

Pour réimporter les données avec Python 3, exécuter depuis ce dossier simplement

    python extract.py C:\V\repos\fmastra

Cette commande remplace teams.js et les écussons dans badges. Elle ne modifie pas fmastra.
