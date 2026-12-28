# Contextual alternates in the workshop

Open **Review glyphs** and select a letter. Try a Narrow, Wide or Pen proposal, then choose **Keep as alternate** to save that drawing alongside the current one. **Accept** replaces the current drawing as usual. Each letter from A–Z, Æ, Ø and Å can have five distinct alternates. Full Latin lets you keep independent sets for the corresponding lowercase letters. In compact mode, lowercase aliases use the capital drawings.

Choose **Import alternate** to add your own drawing, including for protected and locked letters. Use a PNG, JPEG, WebP or SVG under 12 MB with one dark glyph on a light or transparent background. Keep detached parts, such as the dot of a lowercase j, in the same image. Fontur traces all parts together, fits the drawing proportionally to the current glyph's height and vertical position, and keeps its side bearings. The imported drawing gets an advance suited to its width. Check the preview and choose **Keep as alternate**. The project saves the fitted drawing only.

The first saved alternate enables **Contextual alternates** for the current source and source labels. The saved drawings, their advances and a repeated-letter example appear in the review panel. Remove any saved drawing there. Use the checkbox in the Glyphs section to pause substitutions across the preview and both exports while keeping all saved drawings. The review example leaves your preview text intact.

Repeated letters cycle through the base drawing and the saved forms. After A, E, I, O or U, a single letter can start with one of its alternates. Across a single space, the first letter with alternates can rotate to a different form from the previous word. The SVG uses the chosen drawing and advance for each letter. The enabled TTF contains an OpenType `calt` feature, which applications can enable or disable.

Save a `.fontur` project to keep the approved drawings and the switch setting. Projects with contextual data use format version 4. The active workspace stores this data in `review.context`. Other label workspaces store it in `review.workspaces[label].context`. Each entry stores `enabled` and `forms`, a mapping from a letter to its ordered drawing records. Earlier project versions still open. If a family setting makes a saved form match the generated base, Fontur retains the form and skips that substitution until the drawings differ again.

Run `node tests/context-workshop.cjs build/06/02/workshop` after the build to exercise the standalone workshop in Chromium, Firefox and WebKit and produce a generic demonstration project, SVG, TTF and screenshot.

Run `node tests/import-alternate.cjs` to verify local artwork import and reopen the saved project in fresh offline workspaces.

The five-design comparison for trial 06/02 reproduced the 0.5/13 and 06/01 metrics apart from elapsed time. The 33 baseline TTFs, SVGs and specimen PNGs matched byte for byte.
