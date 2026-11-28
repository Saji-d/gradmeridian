# IELTS resource guidelines

Prefer official test owners and recognized providers for Academic and General Training structure, scoring and rubrics. Label the test variant and skill for each resource. Record provider, link, last verification date, official status, learning outcome and access restrictions where available.

Distinguish free access, free access with registration and freemium. A resource's external registration requirement does not introduce an account requirement for GradMeridian. Describe which sections have explanations or provider scoring only when verified. Use direct links and original summaries. Store no copied question banks, paid course content, recordings or test papers.

Keep regional delivery changes separate from general format guidance. Treat third-party self-assessment as practice and preserve official assessment guidance. See [IELTS research](research/ielts.md) and the [seed guide](../data/README.md).

Run `python3 -m workers.ielts_review` to list records whose shared verification date is at least 90 days old or lies in the future. Review the listed publisher pages and confirm access conditions, test type, scoring and explanations before updating the catalogue date. Online probes require exact URLs and reviewed publisher policy in the source approvals. The default report runs offline and leaves all catalogue data intact.

The listening drills use original GradMeridian scripts. The bundled MP3s were rendered locally using eSpeak NG 1.52.0 with US and UK English voices at 150 words per minute, then encoded at 48 kbps with FFmpeg. The browser plays the files directly. Transcripts are available in each drill.

The 2026-11-28 learning release checked the IDP video lesson guide, the IDP familiarisation landing page and the Cambridge IELTS 20 Academic sample PDF at their publisher URLs. IDP lists four skill episodes and links to YouTube. Its familiarisation page lists full-length Listening, Academic Reading and Academic Writing sections and links to objective keys. The separate Inspera test player returned HTTP 403 to direct checks from the verification environment, so playback and scoring inside it could not be confirmed there. Cambridge supplies only a sample excerpt for free. The app links to publisher material and includes only original exercises.
