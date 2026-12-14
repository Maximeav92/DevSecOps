# Base de données PostgreSQL

## Contenu
- `database/init.sql` : table `tasks` et données d'exemple (utilisé par Docker Compose)
- `k8s/12-db-init-configmap.yaml` : le même script pour Kubernetes (à garder identique)
- `k8s/10-configmap.yaml`, `k8s/20-db-statefulset.yaml`, `k8s/21-db-service.yaml`, `k8s/22-db-networkpolicy.yaml`

## Noms à utiliser côté application
| Objet | Nom | Clés |
|---|---|---|
| Namespace | `taskboard` | |
| Service | `db` (port 5432) | |
| ConfigMap | `db-config` | `POSTGRES_DB`, `POSTGRES_USER` |
| Secret | `db-credentials` | `POSTGRES_PASSWORD` |
| Labels des Pods web | `app: taskboard`, `tier: web` | |

L'application reçoit `DB_HOST=db`, et `DB_NAME`, `DB_USER`, `DB_PASSWORD` depuis les clés ci-dessus.

## Déploiement
    kubectl apply -f k8s/00-namespace.yaml
    kubectl create secret generic db-credentials -n taskboard --from-literal=POSTGRES_PASSWORD='<mot-de-passe-fort>'
    kubectl apply -f k8s/
    kubectl -n taskboard rollout status statefulset/db

## Vérification
    kubectl -n taskboard exec db-0 -- psql -U appuser -d appdb -c "SELECT * FROM tasks;"
    ./tests/database/test-persistence.sh

## Nettoyage
    kubectl delete namespace taskboard

Cette commande supprime aussi le volume : les données sont perdues.
