# Rapport DevSecOps - Partie Docker

Auteur : Steeven LEPEMBE

## 1. Objectif

Ma partie du projet consistait a conteneuriser
l'application TaskBoard et a permettre son lancement
avec PostgreSQL grace a Docker Compose.

## 2. Construction de l'image

J'ai utilise une image Node.js 22 Alpine et un
Dockerfile multi-etapes.

La premiere etape installe les dependances de
production avec npm ci --omit=dev. La seconde
recupere uniquement les elements necessaires
a l'execution de l'application.

Le Dockerfile et le fichier .dockerignore sont
places dans le dossier app/.

## 3. Securisation

L'application est executee avec l'utilisateur node,
dont l'UID est 1000, et non avec root.

Le fichier .dockerignore exclut les dependances
locales, les journaux et les fichiers sensibles.

Le mot de passe PostgreSQL est transmis par
variable d'environnement. Le fichier .env est
exclu du depot Git.

## 4. Docker Compose

Deux services ont ete configures :

- web : application Node.js sur le port 3000.
- db : PostgreSQL 16 Alpine sur le port 5432.

Un volume Docker permet de conserver les donnees
apres la suppression et la recreation des conteneurs.

Un healthcheck PostgreSQL permet de verifier
la disponibilite de la base au demarrage.

## 5. Versionnement

Deux images ont ete construites :

- taskboard-web:1.0.0
- taskboard-web:1.1.0

Les deux images occupent 245 Mo sur disque.

La version 1.1.0 ajoute un bandeau visible sur
la page d'accueil. Cette modification permet
de preparer le test de mise a jour Kubernetes T9.

## 6. Tests realises

- Construction Docker : reussie.
- Execution non-root : validee.
- Connexion PostgreSQL : validee.
- Lecture et creation des taches : validees.
- Persistance apres recreation : validee.
- Healthz avec PostgreSQL actif : HTTP 200.
- Readyz avec PostgreSQL actif : HTTP 200.
- Healthz avec PostgreSQL arrete : HTTP 200.
- Readyz avec PostgreSQL arrete : HTTP 503.
- Construction et deploiement de la version 1.1.0 :
  reussis.

Les tests ont ete effectues dans un environnement
d'integration separe avec un schema SQL temporaire
compatible avec la table tasks de l'application.

## 7. Analyse de securite Trivy

Les deux versions ont ete analysees avec Trivy.

| Version | HIGH | CRITICAL | Total |
|---------|------|----------|-------|
| 1.0.0   | 34   | 1        | 35    |
| 1.1.0   | 34   | 1        | 35    |

Ces resultats correspondent au total Node.js
releve dans les rapports de scan.

La modification visuelle de la version 1.1.0
n'a pas augmente le nombre de vulnerabilites
detectees.

Certaines vulnerabilites concernent les
dependances embarquees avec npm. Une mise a
jour des composants concernes et un nouveau
scan seraient necessaires avant une mise en
production.

## 8. Conclusion

La conteneurisation de TaskBoard est fonctionnelle
dans l'environnement de test. Les deux images sont
disponibles pour le deploiement Kubernetes.

L'utilisation d'un build multi-etapes, d'un
utilisateur non-root, de variables d'environnement
et d'un volume persistant permet d'obtenir une
architecture reproductible et mieux securisee.
