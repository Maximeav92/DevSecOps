#!/usr/bin/env bash
# Vérifie que les données PostgreSQL survivent à la suppression du pod.
# Prérequis : Minikube démarré et "kubectl apply -f k8s/" effectué.
set -euo pipefail

NS=taskboard
POD=db-0
MARKER="test-persistance-$(date +%s)"

sql() {
  kubectl -n "$NS" exec "$POD" -- psql -U appuser -d appdb -v ON_ERROR_STOP=1 -tAc "$1"
}

wait_ready() {
  kubectl -n "$NS" wait --for=condition=Ready "pod/$POD" --timeout=120s >/dev/null
}

wait_ready
sql "INSERT INTO tasks (titre) VALUES ('$MARKER');" >/dev/null
echo "Ligne insérée : $MARKER"

OLD_UID=$(kubectl -n "$NS" get pod "$POD" -o jsonpath='{.metadata.uid}')
kubectl -n "$NS" delete pod "$POD"

# Attendre que le StatefulSet ait recréé un nouveau pod
for _ in $(seq 60); do
  NEW_UID=$(kubectl -n "$NS" get pod "$POD" -o jsonpath='{.metadata.uid}' 2>/dev/null || true)
  [ -n "$NEW_UID" ] && [ "$NEW_UID" != "$OLD_UID" ] && break
  sleep 2
done
wait_ready

COUNT=$(sql "SELECT COUNT(*) FROM tasks WHERE titre = '$MARKER';")
sql "DELETE FROM tasks WHERE titre = '$MARKER';" >/dev/null

if [ "$COUNT" = "1" ]; then
  echo "OK : la donnée a survécu à la suppression du pod"
else
  echo "ECHEC : donnée perdue" >&2
  exit 1
fi
