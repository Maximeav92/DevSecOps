# Base de données PostgreSQL

## Choix d'architecture
PostgreSQL 16 (image `postgres:16-alpine`) est déployé sur Minikube avec un StatefulSet d'un réplica. Le StatefulSet donne au pod un nom stable (`postgres-0`) et lui rattache son propre volume. Un Service sans IP virtuelle (headless) nommé `postgres` expose le port 5432 à l'intérieur du cluster.

## Persistance
Un PersistentVolumeClaim de 1 Gi est créé par le StatefulSet. Les données restent sur ce volume quand le pod est supprimé puis recréé.

## Initialisation
Le script `init.sql`, fourni par une ConfigMap, crée la table `items` et deux lignes de test. Il ne s'exécute qu'au premier démarrage, sur un volume vide.

## Configuration et sécurité
- Le nom de la base est dans une ConfigMap, les identifiants dans un Secret.
- Le fichier contenant les identifiants n'est plus versionné ; un fichier `.example` sert de modèle.
- Des limites de CPU et de mémoire encadrent le conteneur.
- Une sonde `pg_isready` indique quand la base est prête.

## Vérification
La persistance se teste avec `tests/database/test-persistence.sh` : insertion d'une ligne, suppression du pod, puis contrôle de sa présence.

## Limites et pistes d'amélioration
- L'ancien mot de passe de démonstration reste visible dans l'historique Git.
- Un Secret Kubernetes est encodé en base64, ce qui n'est pas un chiffrement.
- Aucune NetworkPolicy ne restreint l'accès au port 5432.
- Il n'y a pas de sauvegarde de la base.
