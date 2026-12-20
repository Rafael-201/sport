# Sport

Mon carnet de séances, ouvert depuis le banc de musculation du Centre de contrôle (`https://rafael-201.github.io/sport/`).

- **La scène** : un mannequin de face sur son socle, et son dos dans le miroir. Trois zones sont cliquables :
  - les **épaules et les pecs** → séance **Pecs** (pectoraux, épaules avant, triceps) ;
  - le **dos et les biceps** → séance **Dos** (dos, arrière d'épaules, biceps, avant-bras) ;
  - les **jambes** → séance **Jambes** (quadriceps, ischio-jambiers, mollets).
- **À l'arrivée**, seuls le mannequin et le calendrier sont visibles. Un clic sur une partie du corps fait apparaître sa séance, une seule à la fois, à gauche de l'image, dans un cadre carré relié au muscle principal par une ligne droite lumineuse (pour le dos, la ligne passe derrière le mannequin). Seuls les muscles travaillés gardent leurs couleurs, le reste s'assombrit.
- **Le carnet** : dans chaque séance, on écrit le résumé de ce qu'on a fait, avec sa date. Les séances notées s'affichent sous le formulaire.
- **Le calendrier**, en bas à droite, montre le mois en cours. Un clic l'agrandit : on y voit les séances de chaque jour et on peut en inscrire (Pecs, Dos, Jambes, Course à pied, Autre). « Exporter » et « Importer » permettent de sauvegarder le carnet ou de le passer d'un appareil à l'autre.

Sur téléphone, l'image est recadrée sur le mannequin et le miroir pour qu'on puisse toucher les muscles, et trois boutons Pecs / Dos / Jambes sous l'image ouvrent aussi les séances ; la séance s'affiche sous l'image, puis le calendrier.

Les séances sont gardées **dans le navigateur** (localStorage), et peuvent se **synchroniser** entre l'ordinateur et le téléphone.

## Synchronisation entre appareils

Le carnet est rangé dans le fichier `carnet.json` d'un dépôt GitHub **privé** (`Rafael-201/sport-carnet`), pour que les séances ne soient pas publiques.

- Il faut une clé d'accès GitHub « fine-grained », limitée à ce seul dépôt, avec le droit **Contents : Read and write** et rien d'autre.
- Dans le grand calendrier : **Activer la synchronisation**, puis coller la clé. Une fois par appareil et par navigateur. La clé reste dans ce navigateur ; elle ne doit être collée nulle part ailleurs.
- Le site se synchronise à l'ouverture, quand on revient sur l'onglet, et juste après chaque ajout ou suppression. Le point vert du petit calendrier indique que tout est à jour ; orange : en cours ; rouge : un problème, expliqué dans le grand calendrier (clé expirée, pas de connexion…).
- Si les deux appareils modifient le carnet, les séances s'additionnent. Une suppression se propage aussi : la séance reste dans le fichier, vide et marquée « supprimée ».
- Quand la clé expire : en créer une nouvelle, puis **Réglages** dans le grand calendrier, sur chaque appareil.

« Exporter » et « Importer » restent disponibles pour une sauvegarde à part.

## Fichiers

```
index.html, style.css, app.js     la page
data/scene.json                   les trois séances : nom, muscles, couleur, contour cliquable, point d'arrivée de la ligne
assets/mannequin.webp             l'image
assets/mannequin-sombre.webp      la même, assombrie (séance ouverte)
assets/muscles-<séance>.webp      les muscles de chaque séance, éclairés, sur fond transparent
assets/dos-devant.webp            le mannequin de face dans l'état « séance dos », posé au-dessus de la ligne du dos
outils/                           non publié : l'image source et les scripts qui découpent les muscles
```

## Changer l'image ou les muscles d'une séance

Dans `outils/` (Python avec OpenCV et Pillow), avec l'image dans `src.png` et son masque de peau dans `skin.png` : `silhouettes.py` découpe les deux silhouettes, `regions.py` les muscles (polygones à ajuster si le cadrage change), puis `calques.py assets/` refait les calques et écrit `zones.json`, les contours cliquables à recopier dans `data/scene.json`.
