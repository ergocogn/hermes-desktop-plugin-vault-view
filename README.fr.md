# Vault View

![Vault View — Markdown, images and links in Hermes Desktop](assets/banner.png)

**Votre vault compatible avec Obsidian, directement dans Hermes Desktop.**

[English](README.md) · [Français](README.fr.md)

**Version v0.6.0.**

Vault View mutualise les scans simultanés, garde la note à l’écran lors d’une brève coupure et lit les métadonnées du coffre à la demande. L’explorateur affiche les lignes visibles dans les grandes arborescences. L’aperçu filtre le HTML généré et conserve le Markdown d’origine. L’édition regroupe les écritures du brouillon et le sélecteur retrouve un titre même avec une faute de frappe.

Dans une conversation Desktop compatible, **Lire la note jointe** affiche la copie Markdown envoyée par le bot quand le coffre ne peut pas être ouvert depuis cette conversation. Avec le correctif compagnon de Hermes Bots, une pièce jointe Markdown dans un groupe propose **Ouvrir dans Vault View** à côté de **Télécharger**. Le panneau affiche en lecture seule le texte partagé dans la salle.
[![Installer dans Hermes Desktop](https://img.shields.io/badge/Installer%20dans-Hermes%20Desktop-2563eb)](hermes://plugin/install?repo=ergocogn/hermes-desktop-plugin-vault-view)


Vault View intègre votre base de connaissances Markdown à la conversation. Retrouvez une note, demandez à Hermes de la créer ou de la mettre à jour, suivez ses liens et gardez plusieurs notes ouvertes dans un espace conçu pour un vault plutôt que dans un simple aperçu de fichier.

## Liens en mode lecture dans la version 0.5.4

Cliquez sur un lien de note souligné pour naviguer dans le vault. **HTML** ouvre une page locale dans un onglet isolé de Hermes. **↗** signale un lien externe. Le panneau gauche est l’explorateur de fichiers. Dans le panneau droit, **Liens** affiche les destinations de la note avec leur type.

L’aperçu prend en charge les pages autonomes ainsi que les scripts classiques et feuilles de style locaux du dossier de la page. Si la page exige son emplacement d’origine, choisissez **Ouvrir le fichier HTML d’origine**. L’aperçu conserve les restrictions de sécurité du document.

## Changements de la version 0.5.3

- La validation et le scan utilisent la session active de la passerelle. Si la connexion échoue, le dernier inventaire et la note ouverte restent disponibles.
- Choisissez **Nouvelle carte mentale** dans l’explorateur ou le menu d’un dossier. Saisissez le sujet central, les branches facultatives (une par ligne) et le dossier de destination. Vault View ouvre le fichier `.canvas` créé. Vous pouvez ensuite modifier ses cartes et ses connexions dans Obsidian.

## Changements de la version 0.5.2

- Placer le bouton de l’explorateur à gauche et celui du panneau contextuel à droite.
- Restaurer Vault View à côté de la conversation sans l’ancrer à un panneau suspendu.
- Afficher une seule action sur les cartes de lien profond : **Ouvrir dans Vault View** si la note est fermée ou masquée, **Masquer la note** si elle est ouverte. La réouverture réutilise son onglet et conserve les brouillons.

## Changements précédents de la version 0.5.1

- Action SDK publique `::vault-note{vault="MonVault" path="Notes/Revue été.md"}` dans les nouveaux messages assistant. La carte Markdown propose **Télécharger** et une action qui alterne entre **Ouvrir dans Vault View** et **Masquer la note**. L’ouverture sélectionne l’onglet de cette note s’il existe, ou en crée un sans remplacer ni enregistrer un autre brouillon ; le téléchargement enregistre la note source vérifiée par Hermes lorsque l’action SDK est disponible.
- Contrôle du vault configuré, du chemin Markdown relatif, du confinement canonique et de la conversation active ; refus des changements de contexte, fichiers absents et liens symboliques sortants. Aucun changement de protocole externe ou du cœur.
- Comportement des workspaces conservé et ajout de la lecture des documents JSON Canvas. La carte a été vérifiée avec Windows Desktop et un gateway Unix ; les autres combinaisons natives restent à vérifier.
- Voir [CHAT-NOTES.md](CHAT-NOTES.md) pour l’activation et la recette native. La carte Preview/Télécharger sert des fichiers, pas la navigation Vault View ; elle ne corrige pas un décalage de chemin client/backend.

## Livraison portable des notes

L’envoi de notes par l’agent est désactivé par défaut. Sur une passerelle de confiance, définissez `VAULT_VIEW_ENABLE_NOTE_DELIVERY=1` dans l’environnement de la passerelle et redémarrez-la pour activer l’outil. Réservez cette option aux agents dont tous les utilisateurs sont autorisés à demander les notes du coffre. Chaque envoi crée une copie dans le cache privé de documents Hermes.

L’outil facultatif `vault_view_present_note`, côté agent, prépare une note Markdown existante comme pièce jointe Hermes standard `MEDIA:` lorsque l’utilisateur demande explicitement à la voir ou à la télécharger. Android et les autres clients gardent leur carte de fichier habituelle. Si les parties agent et Desktop sont installées et activées ensemble dans un même paquet, Vault View remplace la carte Desktop par **Télécharger** et **Ouvrir dans Vault View**. L’installation directe du seul plugin Desktop conserve l’ancienne action `::vault-note`, mais ne peut pas remplacer la carte produite par l’outil. Le plugin Desktop transmet la racine du vault configuré à son outil dans un réglage privé côté gateway. `WIKI_PATH` reste un repli pour une installation agent seule. Voir [CHAT-NOTES.md](CHAT-NOTES.md).

Un lien `obsidian://` n’est pas une pièce jointe Hermes : il peut être bloqué sur Desktop ou ouvrir une autre cible sur un appareil où Obsidian est configuré différemment. Il ne crée ni les boutons Vault View ni l’aperçu/téléchargement natif. La carte attendue exige que l’agent émette le tag `MEDIA:` renvoyé par l’outil activé.

Pour une livraison portable, insérer le tag MEDIA renvoyé exactement une fois, sans ajouter de directive `::vault-note`. Desktop transforme déjà cette pièce jointe en carte Vault View ; une directive supplémentaire crée une deuxième carte sur Desktop et du texte brut sur les autres clients. Après activation de l’outil, ouvrir une nouvelle conversation ou recharger les outils de la conversation existante. Vault View n’installe et ne modifie aucun skill Obsidian ni autre extension.

Chaque livraison explicite crée une copie privée dans le cache de documents Hermes et conserve les octets exacts. Son nom de téléchargement reprend le titre complet avec translittération ASCII et tirets entre les mots, afin d’éviter la troncature des chemins contenant des espaces. Vault View affiche toujours le nom original. La note source reste intacte. Chaque pièce jointe reçoit un chemin unique permettant à Hermes d’identifier son outil producteur. Les copies sont conservées pour la conversation selon le cycle de vie du cache hôte ; les notes dépassant 32 Mio sont refusées.

Les commandes de navigation de l’agent portent désormais la conversation d’origine. Si vous changez de conversation avant leur arrivée, Vault View les refuse au lieu d’ouvrir la note dans la conversation active. Les anciennes commandes sans identifiant de conversation sont également refusées ; redemandez la note depuis sa conversation d’origine.

## Changements précédents de la version 0.4.8

- Le plugin reste dans sa propre interface : suppression des accès au DOM de la transcription et des onglets Hermes. La sélection des onglets utilise l’API publique de visibilité.
- Traduction en anglais et en français des derniers libellés de copie de code, encadrés, liens, images et contexte de l’agent.
- Mise à jour des images distantes limitée à Vault View et conservation du point d’entrée pour l’installation directe.

## Changements précédents de la version 0.4.7

- Lecture fiable des longues notes et enregistrement vérifié.
- Les longues notes s’affichent par sections en lecture visuelle et dans l’aperçu à côté de l’éditeur Markdown. Les sections déjà affichées restent visibles pendant la frappe. L’éditeur conserve le texte complet.
- Mise en forme Markdown pendant l’édition, source préservée, recherche par tags et colonnes adaptatives.
- Dans le sélecteur de notes, saisissez quelques mots du titre dans l’ordre souhaité. La recherche accepte les préfixes, ignore les accents et tolère une faute par mot saisi d’au moins quatre caractères, y compris deux lettres voisines inversées.
- Aperçus d’images différés, affichage en détail et aperçu des pièces jointes image/texte/code.
- Workspaces facultatifs par conversation, onglets épinglés, annuler/rétablir et journal privé des pannes.

Les miniatures utilisent ffmpeg si disponible, avec repli vers l’image originale. Le transport des fichiers nécessite des utilitaires Unix/WSL. L’ouverture directe dans Obsidian est temporairement masquée ; l’ouverture externe dépend de la configuration hôte/backend. La validation native des lancements Windows/macOS reste incomplète.

Voir [CHANGELOG.md](CHANGELOG.md) et le guide public de contribution pour les IA [AGENTS.md](AGENTS.md).

## Rechercher. Créer. Naviguer.

| Rechercher dans le vault | Créer et modifier | Explorer les liens |
| --- | --- | --- |
| Recherchez des notes, parcourez les dossiers, filtrez les tags et consultez les liens. | Écrivez directement ou demandez à Hermes d’utiliser son intégration Obsidian CLI configurée. | Suivez les wikilinks, utilisez Précédent et Suivant, ouvrez des onglets ou naviguez dans le graphe. |


## Fonctionnalités

- Lecture visuelle et édition Markdown
- Création, renommage, déplacement et suppression de notes et dossiers
- Recherche, explorateur, plan, tags, backlinks, liens sortants et graphe du vault
- Wikilinks, callouts Obsidian et images locales
- Plusieurs onglets avec leur propre historique de navigation
- Citation explicite d’un passage sélectionné vers la conversation active
- Workspaces facultatifs par conversation (désactivés par défaut), avec plusieurs onglets épinglés globaux
- Barres d’outils responsive selon la largeur réelle du panneau Vault View
- Actualisation automatique après une modification par Hermes, Obsidian CLI ou un autre éditeur
- Compatibilité avec les thèmes Hermes clairs et sombres
- Interface en français, en anglais ou suivant automatiquement la langue de Hermes Desktop
- Commandes principalement représentées par des icônes, avec libellés et infobulles traduits

Le bouton d’une note jointe ouvre l’original si la passerelle peut le lire. Sinon, il affiche la copie jointe en lecture seule dans le panneau latéral. L’entrée du menu gauche affiche Vault View à côté de la conversation. Si la passerelle ne donne pas accès aux fichiers, Vault View peut lire le coffre configuré via une autorisation de dossier Hermes Desktop. Utilisez l’icône de dossier pour l’autoriser une première fois. Le bouton de gauche affiche ou masque l’explorateur ; celui de droite commande le panneau contextuel. La carte de lien profond affiche **Ouvrir dans Vault View** quand la note est fermée ou masquée, puis **Masquer la note** au même endroit quand elle est ouverte. Le masquage conserve les onglets et les brouillons non enregistrés ; la réouverture restaure ou active l’onglet existant.

## Fonctionnement avec Hermes

L’agent Hermes continue d’utiliser son intégration Obsidian CLI existante pour les opérations sur les notes. Vault View fournit l’affichage destiné à l’utilisateur et remplace l’aperçu générique pour les tâches liées à Obsidian. Il peut afficher une note, en ouvrir plusieurs simultanément ou rester masqué pour une opération en arrière-plan.

Le `plugin.js` à la racine reste le point d’entrée autonome. `plugin.yaml` contient uniquement les métadonnées du catalogue ; `desktop/plugin.js` est une copie identique pour l’installation depuis le catalogue. Aucun composant Python, outil Agent ou dépendance d’exécution n’est ajouté.

## Installation

L’archive contient un point d’entrée autonome pour Hermes Desktop avec ses bibliothèques intégrées. L’installation Desktop seule ne nécessite ni compilation ni npm. Le paquet unifié inclut aussi l’outil Python facultatif côté agent.

## Installation en un clic

Le bouton **Installer dans Hermes Desktop** installe la version disponible dans le dépôt public. Pour installer une archive de distribution, utilisez la procédure manuelle ci-dessous.

[**Installer Vault View dans Hermes Desktop**](hermes://plugin/install?repo=ergocogn/hermes-desktop-plugin-vault-view)

Hermes demande une confirmation avant l’installation. Si ce lien n’est pas pris en charge par votre version de Hermes Desktop, utilisez l’installation manuelle ci-dessous.

## Installation manuelle

1. Extrayez le dossier `vault-view` de l’archive dans le dossier actif des plugins Hermes Desktop.
2. Vérifiez que le point d’entrée est `$HERMES_HOME/desktop-plugins/vault-view/plugin.js`.
3. Rechargez les Desktop Plugins dans les paramètres Hermes.
4. Activez **Vault View**.

Utilisez le dossier indiqué par Hermes Desktop. L’application Desktop et son backend peuvent utiliser des emplacements différents, notamment avec WSL ou une machine virtuelle.

## Configuration

Dans la nouvelle interface Hermes Desktop, l’entrée Vault View ouvre le panneau latéral d’Overview. Si la passerelle exige une discussion, le bouton **Ouvrir un dossier de coffre local** permet de parcourir un dossier autorisé dans Hermes et de lire le Markdown source. Cette vue en lecture seule utilise les dossiers visibles depuis le sélecteur du poste Desktop.

Survolez, sélectionnez ou donnez le focus à une carte Canvas pour afficher les icônes de modification, d’ajout de branche et de déplacement. Double-cliquez sur une carte texte ou appuyez sur **F2** pour ouvrir le champ près de la carte. Faites glisser la poignée de déplacement ou utilisez les touches fléchées lorsqu’elle a le focus. La deuxième rangée au-dessus du titre sert aux actions de modification, d’ajout de branche, d’insertion de note et de couleur. Sélectionnez une liaison pour en changer la couleur dans cette même barre. L’icône de chaîne permet de lier une note existante. Le sélecteur ajoute par défaut une carte reliée. Cochez l’option de remplacement pour garder la carte sélectionnée et ses liaisons. L’icône de palette est accessible dans la barre d’édition et sur la carte. La palette s’ouvre près de la carte, en dessous lorsque l’espace le permet. Utilisez **Relier à une autre carte**, puis sélectionnez la destination pour ajouter une liaison. Les branches se placent à droite de leur carte de départ. Les cartes texte utilisent le rendu Markdown de Vault View. Vault View enregistre les modifications dans le fichier Canvas d’origine quand vous le quittez. Si un autre éditeur a changé le fichier, Vault View fusionne les modifications compatibles et conserve en attente celles qui se chevauchent.

Vault View enregistre automatiquement quand vous quittez le mode édition, changez de note ou fermez son onglet. Pour revenir à la dernière version enregistrée, utilisez **Annuler les modifications** dans la barre d’édition avant de quitter. Si le fichier a changé sur le disque, Vault View fusionne les modifications distinctes dans la note d’origine. Les modifications qui se chevauchent sont conservées en privé pour une nouvelle tentative. En cas d’échec d’écriture, Vault View conserve les modifications et réessaie à la réouverture. Le retour à une note récemment lue peut l’afficher depuis le cache pendant la vérification de sa version.

Sur une passerelle Hermes qui exige une session, sélectionnez une conversation active de cette passerelle avant de valider le vault. Saisissez le chemin Unix absolu tel que la passerelle le voit. Vault View vérifie le dossier `.obsidian` et distingue les erreurs de connexion, d’exécution et de réponse. Un échec du scan préserve le dernier inventaire et la note ouverte.

Vault View recherche automatiquement le vault déjà configuré dans Hermes par `WIKI_PATH`. Si aucun vault `.obsidian` valide n’est trouvé, sélectionnez sa racine dans les paramètres.

Le réglage de langue propose **Suivre Hermes Desktop**, **English** et **Français**. Le même panneau permet de restaurer les onglets, d’activer les workspaces par conversation, de réinitialiser les panneaux et de régler séparément le partage de métadonnées sur la note active, les indications à l’agent et les images distantes. Les workspaces par conversation sont désactivés par défaut ; une fois activés, chaque conversation conserve ses onglets ouverts ou fermés et ses brouillons, tandis que les onglets épinglés restent visibles partout. Les options de partage et de réseau sont indépendantes et désactivées par défaut.

La sélection d’un texte dans une note active l’action de citation dans la barre supérieure et ajoute **Copier la sélection** et **Citer la sélection dans la conversation** au menu contextuel de la note. La citation résulte toujours d’une action explicite, cible la conversation Hermes actuellement active et la sélection n’est jamais stockée.

## Confidentialité

- Les fichiers du vault restent sur le système de fichiers local configuré.
- Aucun jeton, identifiant, chemin personnel ou contenu de note n’est intégré au plugin.
- Le contenu complet d’une note n’est jamais joint automatiquement à l’agent.
- Le partage facultatif de la note active est désactivé par défaut et ne transmet que des métadonnées légères.
- Les images distantes sont bloquées par défaut. Leur activation envoie des requêtes à leurs fournisseurs, sans référent. Ouvrir explicitement un lien web contacte son site via le composant isolé du SDK ou le navigateur externe.
- Les indications de navigation à l’agent sont une option indépendante et traduite.
- Le chemin du vault est conservé dans le stockage local privé de Vault View et dans un réglage privé côté gateway pour son outil de livraison facultatif. Une livraison explicite crée une copie conservée dans le cache de documents hôte. Ces données locales sont exclues du paquet.

Les captures utilisent un vault de démonstration synthétique. Elles ne contiennent aucun chemin personnel, aucune conversation privée ni note réelle ; leurs métadonnées PNG ont été supprimées.

## Compatibilité

- Hermes Desktop >=0.21.5 avec prise en charge des Desktop Plugins
- Vault Markdown local compatible avec Obsidian
- Transport Unix Linux ou macOS. Windows Desktop peut utiliser un backend Unix hébergé dans WSL ; les gateways Windows natifs ne sont pas pris en charge par le transport POSIX.

## Support et contributions

Utilisez les [GitHub Issues](https://github.com/ergocogn/hermes-desktop-plugin-vault-view/issues) pour le support, les bugs et les propositions. Consultez [CONTRIBUTING.md](CONTRIBUTING.md), [SUPPORT.md](SUPPORT.md) et [SECURITY.md](SECURITY.md) avant de partager des journaux ou des captures.

## Projet indépendant

Vault View est un projet communautaire indépendant publié par ergoCogn sàrl. Il n’est ni affilié, ni sponsorisé, ni approuvé par Dynalist Inc., l’éditeur d’Obsidian, ou par Nous Research, le mainteneur d’Hermes. Les noms de produits servent uniquement à décrire la compatibilité.

## Licence

[MIT](LICENSE) © 2026 ergoCogn sàrl
