# DevSecOps
## Deploiement avec Docker Compose

Membres : Steeven, Manil, Elyès & Maxime

### Prerequis

- Docker
- Docker Compose
- Application et schema SQL compatibles integres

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

