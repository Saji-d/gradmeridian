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
fixture_psql() {
  docker exec -i "$container" psql -X -q -h /var/run/postgresql -v ON_ERROR_STOP=1 -U postgres "$@"
}
guard=supabase/tests/require-disposable.sql
if fixture_psql -v disposable_fixture=1 < "$guard"; then
  echo "Fixture guard accepted an unmarked database" >&2
  exit 1
fi
fixture_psql -c "comment on database postgres is 'GradMeridian disposable fixture database';"
if fixture_psql < "$guard"; then
  echo "Fixture guard accepted a missing opt-in" >&2
  exit 1
fi
if fixture_psql -h 127.0.0.1 -v disposable_fixture=1 < "$guard"; then
  echo "Fixture guard accepted a TCP connection" >&2
  exit 1
fi
docker cp supabase/tests "$container:/tmp/gradmeridian-tests"
fixture_psql -f /tmp/gradmeridian-tests/auth_stub.sql
for migration in supabase/migrations/*.sql; do
  fixture_psql < "$migration"
done
for test in rls scholarship_catalog academic_catalog worker_review owner_profile owner_records; do
  fixture_psql -v disposable_fixture=1 -f "/tmp/gradmeridian-tests/$test.sql"
done
echo "PostgreSQL migration and RLS checks passed"
