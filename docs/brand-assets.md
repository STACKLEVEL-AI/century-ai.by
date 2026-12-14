# Century brand assets

The December 2026 identity uses the supplied custom Century wordmark and a
three-bar monogram. The uploaded PNG masters are preserved byte for byte in
`public/brand/` as `century-avatar-*.png`, `century-monogram-*.png`,
`century-company-cover-*.png` and `century-profile-cover-*.png`.

## Website assets

- `century-logo.svg`: grey wordmark for light backgrounds.
- `century-logo-white.svg`: white wordmark for dark backgrounds.
- `century-symbol.svg` and `century-symbol-white.svg`: the three-bar monogram.
- `src/app/icon.svg`: the same monogram on the dark brand background.

Run `npm run assets:brand` to reproduce these website assets. The two wordmark
files are self-contained SVG wrappers around the supplied PNG artwork, with an
alpha mask and the existing 221 × 58 layout frame. They are not vector tracings;
the original lettering and antialiasing are retained. The press page offers the
original PNG downloads. Use an original vector master if print-scale artwork
is required in the future.

The brand colours are dark `#1F2328`, grey `#4C4F53`, light `#F8F8F9` and white
`#FFFFFF`. Light and dark wordmark variants are selected by the existing site
header state. Product pages, the footer and social previews share the same
assets, so the identity stays consistent.

`npm run localize` regenerates Russian and Belarusian social previews using the
current white wordmark. No manual edits to generated language files are needed.
