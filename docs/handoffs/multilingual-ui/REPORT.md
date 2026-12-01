# Multilingual UI

## Changed
- Added an EN/JA/KO language menu beside the recipe header theme button, with a persisted selection and matching document language.
- Translated visible UI, status messages, errors, and accessibility labels across recipes, Discover, Ask, meal planning, shopping, import, login, and settings.
- Kept Japanese and Korean labels short and allowed wrapping where screens need more room.

## Tested
- `bun test`: 264 passed, 0 failed.
- `bun run build`: passed, including TypeScript checking.
- `git diff --check`: passed.
- Static JSX text audit: remaining literals are the Whisk brand, symbols, abbreviations, URL/file examples, and decorative image alt text.
- Local browser opened the login screen. Authenticated mobile layout could not be checked without a local book or demo API.

## Left / follow-ups
- Check the authenticated header and major screens on a narrow mobile viewport after the preview deploy.
- User-provided recipe content and third-party feed content remain in their original language.
