# Base de données PostgreSQL

## Contenu
- `init.sql` : création de la table `items` et données de test
- `k8s/database/` : manifests Kubernetes (ConfigMap, Secret, StatefulSet, Service)

## Paramètres
- Service : `postgres` (port 5432)
- Base : `appdb`, utilisateur : `appuser`
- Mot de passe : secret `postgres-secret`

## Déploiement (Minikube)
    minikube start --driver=docker
    kubectl apply -f k8s/database/
    kubectl wait --for=condition=Ready pod/postgres-0 --timeout=120s

## Vérification
    kubectl exec postgres-0 -- psql -U appuser -d appdb -c "SELECT * FROM items;"

## Test de persistance
    kubectl delete pod postgres-0
    kubectl wait --for=condition=Ready pod/postgres-0 --timeout=120s
    kubectl exec postgres-0 -- psql -U appuser -d appdb -c "SELECT * FROM items;"

Les données sont conservées grâce au PersistentVolumeClaim (1Gi) du StatefulSet.
