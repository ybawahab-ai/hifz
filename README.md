# Hifz: Juz 30

Live: https://ybawahab-ai.github.io/hifz/

A small web app to memorize Juz 30 of the Quran (Hafs) and keep it. Read a few ayat at night, recite them to the microphone, recite them again the next morning before seeing them, then review after about 3, 7, 14 and 30 days, about 45 ayat a day at most.

Plain static files, no accounts. Progress stays on the phone (localStorage plus an IndexedDB copy).

- `core.js`: the plan, review calendar and similar verses (no screen code)
- `app.js`: screens, sound, voice check
- `align.js`: lines up what was heard with what the passage should sound like, and finds skipped, wrong and wrongly voweled words
- `data/ph.json`: the sounds of every word, taken from the voice engine's reference
- `data/juz30.json`: text and meanings. **Never edit the Quran text by hand.**
- `data/t-*.json`: word timings per reciter
- On each change, give all `?v=` stamps, `VER` in app.js and `VERSION` in sw.js the same new value.
- `tools/`: data builder and tests

## Sources
- Quran text: Tanzil Project (https://tanzil.net), Uthmani, unchanged; compared with the QuranEnc copy.
- Hard words: As-Siraj fi Bayan Gharib al-Quran, from QuranEnc (https://quranenc.com).
- Tafsir al-Muyassar, from https://github.com/spa5k/tafsir_api
- Word timings: https://github.com/muslimappuz/quran-word-timings (CC BY 4.0), word numbers converted to the Uthmani words.
- Recitations stream from https://everyayah.com
- Voice check: https://github.com/yazinsai/tilawa (MIT)
- Fonts: Amiri Quran and Readex Pro (SIL OFL)
