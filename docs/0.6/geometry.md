# Shared curve geometry

The Fontur development build on `develop/kontur-0.10` uses the Blood module [curve_geometry.blood](../../curve_geometry.blood) from Kontur. It is compiled into the workshop. Opening Fontur does not load Kontur or contact a server.

[Tracing](../../trace.blood) fits quadratic curves to glyph contours. Both applications use the same length, squared distance, Bézier weight and least-squares accumulator. Fontur solves for both coordinates of a TrueType control point. Kontur uses the same calculation in a coordinate system aligned with the chord.

The canonical source lives in Kontur. From a sibling Kontur checkout, run `sh tests/adaptive/core.sh check` to check the pinned copy or `sh tests/adaptive/core.sh sync` to update a clean copy. Run both projects' tests after syncing.

Compared with Fontur `56e7606`, the five original designs produced identical extended 46-glyph outlines, advances, TTFs, SVGs and specimen sheets in all four trials. The selected engine also reproduced every Full Latin SVG and TTF across all five designs (350 mappings per font). The original offline library is unchanged.

This is a numerical core. Fontur still rasterizes imported SVGs. It handles letter segmentation, construction, contextual alternates and font serialization itself.
