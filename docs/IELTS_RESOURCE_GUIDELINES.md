# IELTS resource guidelines

Prefer official test owners and recognized providers for Academic and General Training structure, scoring and rubrics. Label the test variant and skill for each resource. Record provider, link, last verification date, official status, learning outcome and access restrictions where available.

Distinguish free access, free access with registration and freemium. A resource's external registration requirement does not introduce an account requirement for GradMeridian. Describe which sections have explanations or provider scoring only when verified. Use direct links and original summaries. Store no copied question banks, paid course content, recordings or test papers.

Keep regional delivery changes separate from general format guidance. Treat third-party self-assessment as practice and preserve official assessment guidance. See [IELTS research](research/ielts.md) and the [seed guide](../data/README.md).

Run `python3 -m workers.ielts_review` to list records whose shared verification date is at least 90 days old or lies in the future. Review the listed publisher pages and confirm access conditions, test type, scoring and explanations before updating the catalogue date. Online probes require exact URLs and reviewed publisher policy in the source approvals. The default report runs offline and leaves all catalogue data intact.

The listening drills use original GradMeridian scripts. The bundled MP3s were rendered locally using eSpeak NG 1.52.0 with US and UK English voices at 150 words per minute, then encoded at 48 kbps with FFmpeg. The browser plays the files directly. Transcripts are available in each drill.

The 2026-11-28 learning release checked the IDP video lesson guide, the IDP familiarisation landing page and the Cambridge IELTS 20 Academic sample PDF at their publisher URLs. IDP lists four skill episodes and links to YouTube. Its familiarisation page lists full-length Listening, Academic Reading and Academic Writing sections and links to objective keys. The separate Inspera test player returned HTTP 403 to direct checks from the verification environment, so playback and scoring inside it could not be confirmed there. Cambridge supplies only a sample excerpt for free. The app links to publisher material and includes only original exercises.

## Original full-length mock sections

Reviewed 2026-11-29. The free, unofficial mocks are linked from the mock library and the Listening and Reading skill pages. The format follows the [IELTS Listening format](https://ielts.org/take-a-test/test-types/ielts-academic-test/ielts-academic-format-listening) and [IELTS Academic Reading format](https://ielts.org/take-a-test/test-types/ielts-academic-test/ielts-academic-format-reading). The computer-style Listening mock includes four parts of ten questions and two minutes of final checking within its 30-minute session. Academic Reading gives 60 minutes for three passages and 40 questions.

The passages, dialogues, prompts and answer explanations were written for GradMeridian. No publisher test content or recording was used. The Listening recording was rendered from the checked-in scripts with eSpeak NG 1.52.0 voices and encoded as a 32 kbps mono MP3 with FFmpeg. It lasts 30 minutes, including scripted question previews, pauses between groups and final checking. The synthetic recording is bundled and requires no registration. Each part's transcript is available after submission.

The key was checked against the original passages and scripts. The test suite confirms the question counts, key and option correspondence, and the supporting excerpt for each item. The browser suite covers timing, submission, playback, answer review and progress after reload. Progress stores the raw correct-answer count and duration using the existing IELTS record. The mocks provide no band conversion.
