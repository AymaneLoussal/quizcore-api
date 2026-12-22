# Diagrammes UML

Les diagrammes se modifient avec draw.io, à partir des fichiers `.drawio` du dossier `diagrammes/`. Les images `.png` affichées ici sont exportées depuis ces fichiers.

Pour modifier un diagramme :

1. Ouvrir le fichier `.drawio` sur [app.diagrams.net](https://app.diagrams.net) ou avec l'application draw.io.
2. Faire les changements et enregistrer le fichier `.drawio`.
3. Choisir Fichier > Exporter en tant que > PNG, puis remplacer l'image du même nom.

Les fichiers `.puml` sont l'ancienne version texte (PlantUML). Ils ne sont plus mis à jour.

## Diagramme de classes

Bleu : collection MongoDB. Jaune : sous-document imbriqué. Losange : composition.

![Diagramme de classes](diagrammes/classes.png)

## Diagramme de cas d'utilisation

À gauche : les acteurs principaux. À droite : le service IA, un système externe. Violet : fonctions d'assistance IA, facultatives et pas encore développées.

![Diagramme de cas d'utilisation](diagrammes/cas-utilisation.png)

## Séquence : connexion et route protégée

![Séquence de connexion](diagrammes/sequence-connexion.png)

## Séquence : soumission et correction d'une tentative

Ce diagramme décrit la conception prévue. Il est à vérifier quand les modules `attempts` et `grading` seront écrits.

![Séquence d'une tentative](diagrammes/sequence-tentative.png)
