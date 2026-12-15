# DevSecOps
## Deploiement avec Docker Compose

Membres : Steeven, Manil, Elyès & Maxime

### Prérequis

Docker Desktop, minikube et kubectl. Versions utilisées :

- Docker Desktop 4.65.0 (Docker Engine 29.2.1)
- minikube v1.39.0
- kubectl client v1.34.1, cluster Kubernetes v1.35.0

### Configuration

Copier .env.example vers .env et remplacer
le mot de passe par une valeur forte.

### Construction et lancement

```bash
docker compose build web
docker compose up -d
docker compose ps
```

Application : http://localhost:3000

### Verification

```bash
curl http://localhost:3000/healthz
curl http://localhost:3000/readyz
curl http://localhost:3000/api/tasks
```

### Construction des deux versions

```bash
docker build --build-arg APP_VERSION=1.0.0 -t taskboard-web:1.0.0 ./app
docker build --build-arg APP_VERSION=1.1.0 -t taskboard-web:1.1.0 ./app
```

### Verification non-root

```bash
docker run --rm --entrypoint id taskboard-web:1.0.0
docker run --rm --entrypoint id taskboard-web:1.1.0
```

### Analyse Trivy

```bash
trivy image --severity HIGH,CRITICAL taskboard-web:1.0.0
trivy image --severity HIGH,CRITICAL taskboard-web:1.1.0
```

### Arret des conteneurs

```bash
docker compose down
```

Ne pas utiliser down -v si les donnees doivent
etre conservees.

Rapport technique : docs/rapport-docker.md
Rapport final (PDF) : docs/rapport.pdf — schéma : docs/architecture.png



## Déploiement sur Kubernetes (minikube)

### Prérequis

Docker Desktop, minikube et kubectl. Versions utilisées : voir la liste plus haut (Docker Desktop 4.65.0, minikube v1.39.0, kubectl v1.34.1, Kubernetes v1.35.0). Pour afficher les vôtres :

```bash
docker version
minikube version
kubectl version
```

### 1. Démarrer le cluster

```bash
minikube start --driver=docker --cni=calico --kubernetes-version=v1.35.0
```

`--cni=calico` est nécessaire pour que la NetworkPolicy de la base (`22-db-networkpolicy.yaml`) soit appliquée.

### 2. Construire les images et les charger dans minikube

```bash
docker build --build-arg APP_VERSION=1.0.0 -t taskboard-web:1.0.0 ./app
docker build --build-arg APP_VERSION=1.1.0 -t taskboard-web:1.1.0 ./app
minikube image load taskboard-web:1.0.0
minikube image load taskboard-web:1.1.0
```

### 3. Créer le Secret (jamais versionné)

```bash
kubectl apply -f k8s/00-namespace.yaml
kubectl create secret generic db-credentials -n taskboard --from-literal=POSTGRES_PASSWORD='<mot-de-passe-fort>'
```

Le modèle est dans `k8s/11-secret.example.yaml`.

### 4. Déployer

```bash
kubectl apply -f k8s/
kubectl get all -n taskboard
```

### 5. Accéder à l'application

```bash
minikube service web -n taskboard
```

Avec le driver Docker sous Windows, laisser ce terminal ouvert pendant l'utilisation.

## Scénarios de test

| # | Commande | Résultat attendu |
|---|---|---|
| T1 | `kubectl apply -f k8s/` puis `kubectl get all -n taskboard` | Tous les Pods `Running` et `Ready` en moins de 2 min |
| T2 | `minikube service web -n taskboard` | La liste des tâches s'affiche dans le navigateur |
| T3 | Créer 3 tâches dans l'interface, puis rafraîchir | Les 3 tâches sont listées |
| T4 | `kubectl delete pod db-0 -n taskboard` | `db-0` est recréé, les 3 tâches sont toujours là |
| T5 | `kubectl get pods -n taskboard -l tier=web` puis `kubectl delete pod <nom-d-un-pod-web> -n taskboard` | Un nouveau Pod remplace l'ancien, l'appli reste accessible grâce au 2e réplica |
| T6 | `kubectl scale statefulset db --replicas=0 -n taskboard` puis `kubectl get pods -n taskboard -w` | Les Pods web passent en `0/1` sans redémarrer (RESTARTS ne bouge pas). Remettre avec `--replicas=1` : ils redeviennent `1/1` |
| T7 | `kubectl get svc -n taskboard` | `db` est en `ClusterIP` sans NodePort, `web` en `NodePort` 30080 |
| T8 | `git grep -i password` et `docker history taskboard-web:1.0.0` | Aucun mot de passe en clair |
| T9 | `kubectl set image deployment/web web=taskboard-web:1.1.0 -n taskboard` puis `kubectl rollout status deployment/web -n taskboard` | Mise à jour progressive, le bandeau « Version 1.1.0 » apparaît. Retour arrière : `kubectl rollout undo deployment/web -n taskboard` |

## Nettoyage

```bash
kubectl delete namespace taskboard
minikube stop
```

Supprimer le namespace supprime aussi le volume de la base : les données sont perdues.
