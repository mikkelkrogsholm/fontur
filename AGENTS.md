# Fontur

Fontur's public interface, source, tests and documentation are in English. Blood implements type geometry, tracing and TrueType export. JavaScript hosts WebAssembly and handles browser I/O. Use `blood guide` and `blood guide std` for language details.

## Design experiments

Follow the Kontur workflow. The lead owns the goal, baseline, integration and quality decision. Delegate a single bounded change to one developer at a time in a separate checkout of the latest accepted version. Use GPT-6.2 Sol Medium by default, escalating to High for a concrete alternative that needs it.

* Freeze the reference set before the first change. Never pass the names or hidden reference glyphs to the generator. Support new input by generalizing the design rules.
* Count one iteration for a changed candidate measured on all five type designs. Reruns, infrastructure, unchanged measurements and commentary do not count. Keep the agreed limit, up to 20 for 0.2.
* Run `./build.sh` (Blood check, test, lint, WebAssembly and bundling) and `node tests/measure.cjs build/rounds/NN` for every candidate. Review each row, each specimen and any large letter-level changes. Compare against both the fixed baseline and the best accepted candidate. Keep a recoverable copy of the best. Log the reason and any trade-offs, including rejected tests, in the English trial log. Change strategy after three unproductive attempts.
* Continue autonomously until the goal, agreed limit or a real blocker. Test the final selection in the supported browsers, including held-out sources, and verify offline packaging.

See docs/0.2 for the run, tests/designs/five.json for source fingerprints and tests/measure.cjs for scoring.

[Version 0.2](docs/0.2/trials.md) reached its goal after 20 trials. Trial 20 is the selected engine. The [first](tests/designs/holdout.json) and [second](tests/designs/final.json) validation sets are now known. Select fresh files for independent validation of a later release.

For 0.3, [the goal and trial log](docs/0.3/trials.md) use the same five designs with the extended benchmark. Run ./build.sh and node tests/measure.cjs build/03/NN --extended for every candidate. Review both compare.png and extras.png and check the alphabet fingerprints. Use up to 20 trials.

[Version 0.3](docs/0.3/validation.md) reached its goal on trial 19. The selected engine and UI reproduce [19.json](docs/0.3/19.json). The five files in tests/designs/validation-03.json are now known. Freeze a new validation set for subsequent versions. The owner has authorized the public library on GitHub Pages.

[Version 0.4](docs/0.4/validation.md) selected trial 04. Check the five default SVGs and TTFs and both specimen sheets against 00 and 04 when packaging the workshop. Keep the four library TTFs and their ZIP byte-identical unless a library change is in scope. For project changes, check saved drawings and advances as well as export bytes across Chromium, Firefox and WebKit. The five frozen files in tests/designs/validation-04.json are now known. Select fresh files for independent validation of a later release and keep reference fonts and specimen sheets local.

[Version 0.5](docs/0.5/validation.md) selected trial 13 after 13 measured trials. Full Latin covers 350 code points and preserves all 46 original drawing records and their exported outlines and advances. The five frozen files in `tests/designs/validation-05.json` are now known. Freeze a fresh independent validation set for subsequent versions. Keep reference fonts and benchmark specimens local.

For release QA, run `BLOOD_NO_VERDICT_CACHE=1 ./build.sh`, then `./package-offline.sh` and `node tests/offline.cjs`. Reproduce the original and Latin metrics, compare the default and expanded exports and sheets byte for byte, and run the strict Latin checker against the five benchmark fonts and 34 settings exports. The [reproduction commands](docs/0.5/validation.md#reproducing-the-tests) include the Chromium, Firefox and WebKit project checks. The 0.5 release uses the original public library assets.

[Version 0.6.0](docs/0.6/trials.md) selected stage 06 (`4820cd9`). It adds opt-in contextual alternates and offline alternate import. Both `tests/designs/validation-06.json` and `tests/designs/final-06.json` are now known. Freeze a fresh independent validation set for subsequent versions. The four compact library faces and their ZIP match the 0.5 release byte for byte.

## Blood engineering

For Blood changes and reviews, use both `$blood` and `$blood-engineering`. Check the project’s pinned toolchain. Pass the same guidance to delegated workers. If skill discovery is unavailable, look under `~/.blood/default/share/skill/SKILL.md` and `~/.codex/skills/blood-engineering/SKILL.md`. Keep computation free of host access, use typed errors and validated domain types, and verify changes against the project’s existing tests and baselines.
