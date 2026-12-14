# Base de données PostgreSQL

## Choix d'architecture
PostgreSQL 16 (image `postgres:16-alpine`) est déployé dans le namespace `taskboard` par un StatefulSet d'un réplica : le composant a un état, il lui faut une identité stable (`db-0`) et son propre volume. L'application le joint par le Service ClusterIP `db`, sur le port 5432. La base n'est pas exposée hors du cluster.

## Persistance
Le StatefulSet crée un PersistentVolumeClaim de 1 Gi (`db-data-db-0`). Les données restent sur ce volume quand le Pod est supprimé puis recréé.

## Initialisation
La ConfigMap `db-init`, montée dans `/docker-entrypoint-initdb.d`, crée la table `tasks` (id, titre, terminee, date_creation) et deux tâches d'exemple. Le script ne s'exécute que sur un volume vide.

## Configuration et sécurité
- Nom de la base et utilisateur dans la ConfigMap `db-config`.
- Mot de passe dans le Secret `db-credentials`, créé à la main et absent du dépôt ; `11-secret.example.yaml` sert de modèle.
- NetworkPolicy limitant le port 5432 aux Pods `tier: web`.
- Requests et limits : 100m à 500m de CPU, 128 à 512 Mi de mémoire.
- Sonde `pg_isready` sur l'interface réseau, pour ne pas déclarer la base prête pendant l'initialisation.

## Vérification
`tests/database/test-persistence.sh` insère une tâche, supprime le Pod, puis contrôle qu'elle est toujours là.

## Limites et pistes d'amélioration
- Un Secret Kubernetes est encodé en base64, pas chiffré. En production : chiffrement au repos d'etcd, Sealed Secrets ou coffre externe.
- La NetworkPolicy n'a d'effet qu'avec un plugin réseau compatible (`minikube start --cni=calico`). Son blocage reste à tester.
- Un ancien mot de passe de démonstration reste visible dans l'historique Git.
- Il n'y a pas de sauvegarde de la base.
