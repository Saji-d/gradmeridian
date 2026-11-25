# Deployment

GradMeridian runs with checked-in data by default. Scholarship and academic catalogue reads can use the Supabase Data API. Hosting requires an approved Supabase Free and Vercel Hobby project. Review the [free-tier budget](FREE_TIER_BUDGET.md) and [security requirements](SECURITY_AND_PRIVACY.md) first.

## Local catalogue database

Use Docker, the Node and pnpm versions declared in the project, and the CLI version below. From the repository root, start the local API and PostgreSQL services.

```bash
npx --yes supabase@3.4.0 start -x studio,mailpit,realtime,storage-api,imgproxy,edge-runtime,logflare,vector,postgres-meta,supavisor,gotrue
```

Use the local API URL and secret key from `npx --yes supabase@3.4.0 status`. Enter the key at the prompt in your private shell. The import validates the checked-in scholarship and academic JSON. It publishes each catalogue in a separate transaction. An unchanged re-import leaves the academic snapshot, scholarship rows, linked cycle content and source evidence stable.

```bash
read -rs -p 'Local Supabase secret key: ' gradmeridian_import_key
printf '\n'
SUPABASE_URL=http://127.0.0.1:54321 SUPABASE_SERVICE_ROLE_KEY="$gradmeridian_import_key" pnpm import:scholarships
unset gradmeridian_import_key
```

Use the local publishable key to run the app with the database. Leaving both app variables unset serves the JSON. With both configured, scholarship request failures show a retry state. Academic routes use checked-in JSON when their snapshot is unpublished, unreachable or invalid.

```bash
read -rs -p 'Local Supabase publishable key: ' gradmeridian_publishable_key
printf '\n'
SUPABASE_URL=http://127.0.0.1:54321 SUPABASE_PUBLISHABLE_KEY="$gradmeridian_publishable_key" pnpm dev
unset gradmeridian_publishable_key
npx --yes supabase@3.4.0 stop
```

## Hosted database setup

For an existing Phase 2 database, the Phase 3 app can deploy first. Scholarship reads continue through the existing migration, and academic routes use the reviewed JSON while the academic RPC is missing or the snapshot is unpublished. Apply the academic migration before running the importer. The importer publishes scholarships first, so running it before that migration can update scholarships and then exit with an academic RPC error.

1. In the approved Supabase project, enable the Data API with the `public` schema exposed. Leave `catalog_private` out of the exposed schemas. Keep public signups and anonymous sign-ins disabled in Supabase as a defense-in-depth setting. Anonymous catalogue requests use the public API role and require no Auth identity.
2. From the repository root, sign in with the operator's CLI account and link the project. Enter the project reference and database password when requested by your shell or the CLI. Inspect the dry run and apply all migrations.

   ```bash
   npx --yes supabase@3.4.0 login
   read -r -p 'Supabase project reference: ' gradmeridian_project_ref
   npx --yes supabase@3.4.0 link --project-ref "$gradmeridian_project_ref"
   npx --yes supabase@3.4.0 db push --remote --dry-run
   npx --yes supabase@3.4.0 db push --remote
   unset gradmeridian_project_ref
   ```

3. Use the project URL and Supabase secret key (or legacy `service_role` key) to publish the curated seed from your local shell. The key is passed only to the import process. Keep it out of environment files, logs and the app configuration.

   ```bash
   read -r -p 'Supabase project URL: ' gradmeridian_supabase_url
   read -rs -p 'Supabase secret key: ' gradmeridian_import_key
   printf '\n'
   SUPABASE_URL="$gradmeridian_supabase_url" SUPABASE_SERVICE_ROLE_KEY="$gradmeridian_import_key" pnpm import:scholarships
   unset gradmeridian_supabase_url gradmeridian_import_key
   ```

4. Verify the anonymous API call to `/rest/v1/rpc/read_scholarship_catalog` using the project publishable key in the `apikey` header. It should return the expected count of public records. Check the app's scholarship list, a detail route and a destination page. Also check `/rest/v1/rpc/read_academic_catalog` for the university and programme counts, then open an academic detail page. Allow up to five minutes for cached responses to refresh after later imports.

See the [Supabase CLI reference](https://supabase.com/docs/reference/cli/introduction) and [API key guide](https://supabase.com/docs/guides/getting-started/api-keys).

## Hosted app setup

Before connecting the repository or uploading content to Vercel, verify that Model Training is disabled in the team's settings. Keep the deployment local if the opt-out cannot be verified. Configure `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` as server-side app environment variables for the intended Vercel environment and redeploy after changing them. Use the project URL, with no Data API path appended, and its publishable key. Set Preview separately if previews need database access. The app uses the publishable key and the public catalogue policy. Verify response headers, cache behavior and environment separation after deployment. Leave scheduled ingestion disabled. [Vercel environment variables](https://vercel.com/docs/environment-variables), [Vercel terms](https://vercel.com/legal/terms)

## Browser personalization

Phase 5 uses the existing public catalogue and adds no database migration or visitor identity setup. Open Profile, Settings and My Matches in public browsing mode to verify browser-local editing, export, import and clearing.
