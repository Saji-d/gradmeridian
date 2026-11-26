#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."

container=$(docker run -d --network none -e POSTGRES_HOST_AUTH_METHOD=trust postgres:17-alpine)
cleanup() {
  docker rm -fv "$container" >/dev/null
}
trap cleanup EXIT
ready=false
for ((attempt=0; attempt<30; attempt++)); do
  if docker exec "$container" pg_isready -h 127.0.0.1 -U postgres >/dev/null 2>&1; then
    ready=true
    break
  fi
  sleep 1
done
if [[ "$ready" != true ]]; then
  docker logs "$container" >&2
  exit 1
fi
apply() {
  docker exec -i "$container" psql -X -q -v ON_ERROR_STOP=1 -U postgres < "$1"
}
apply supabase/tests/auth_stub.sql
for migration in supabase/migrations/*.sql; do
  apply "$migration"
done
apply supabase/tests/rls.sql
apply supabase/tests/scholarship_catalog.sql
apply supabase/tests/academic_catalog.sql
apply supabase/tests/worker_review.sql
apply supabase/tests/owner_profile.sql
apply supabase/tests/owner_records.sql
echo "PostgreSQL migration and RLS checks passed"
