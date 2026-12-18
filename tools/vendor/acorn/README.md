# Acorn 8.19.2

[Acorn](https://github.com/acornjs/acorn/tree/8.19.2/acorn) parses JavaScript for the offline static checker in `tools/check.mjs`. Only the source distribution includes it. The map and its workers do not depend on it.

The unmodified `dist/acorn.mjs` and [MIT license](LICENSE) come from the npm package `acorn@8.19.2`. The SHA-256 of `acorn.mjs` is `7ae995d30aa3613cc5a97642bd65b6fe9416aca8c1f4d2f66bd73b1376360040`.

When upgrading, copy both files from the same package, update the version and digest here, then run `node --test tests/static-check.test.mjs` and `node tools/check.mjs` on the flat and versioned sites.
