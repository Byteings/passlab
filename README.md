# PassLab

Generate strong passwords, check the ones you already have, and see in your own browser why
some hashes are safe to store and others are not.

Everything runs client-side. There is no backend, no account, no analytics, and nothing is written
to storage: close the tab and the app forgets you existed.

## Quick start

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # 49 unit tests
npm run build    # type-check, then production bundle into dist/
npm run preview  # serve the built bundle
```

Node 20+ (built and tested on Node 24).

## What it does

**Generate** - passwords of 8-128 characters with per-class toggles (uppercase, lowercase,
numbers, symbols), optional look-alike exclusion (`0/O`, `1/l/I`), or passphrases of 3-12 words
with a chosen separator. Shows entropy in bits, a copy button whose clipboard entry is wiped after
30 seconds, and a masked output you can reveal on demand.

**Check** - paste a password and get a zxcvbn score (0-4), the guessed keyspace, the patterns that
made it weak, actionable feedback, and the time to crack it in three attack scenarios: a throttled
online attacker (100 guesses/hour), an offline fast-hash attacker (10^10 guesses/second), and an
offline slow-KDF attacker (10^4 guesses/second).

**Hash** - hash the same value with SHA-256, bcrypt and Argon2id, and compare the wall-clock cost
in your own browser. bcrypt's cost factor and Argon2id's memory and iteration count are adjustable,
so you can watch the work per guess climb.

## Layout

```
src/
  lib/                 pure logic, no React - all unit tested
    random.ts          crypto.getRandomValues + rejection sampling
    charsets.ts        character classes and the pool builder
    entropy.ts         log2 formula and the weak/fair/strong/excellent tiers
    generator.ts       password generation rules
    wordlist.ts        350-word passphrase list
    passphrase.ts      word-based generation
    clipboard.ts       copy, plus verify-then-clear
    strength.ts        zxcvbn setup, scoring, crack-time scenarios
    hash.ts            SHA-256, bcrypt and Argon2id wrappers
    format.ts          duration, compact-number and millisecond formatting
  components/
    ui.tsx             Card, Slider, Toggle, Segmented
    Tabs.tsx           accessible tab bar (roving tabindex, arrow/Home/End keys)
    GenerateTab.tsx
    CheckTab.tsx       lazily loaded
    HashTab.tsx        lazily loaded
    useClipboard.ts    copy state and the 30-second countdown
  App.tsx              shell, dark mode, tab routing
```

The `lib/` layer holds every decision worth testing and imports nothing from React, which is why
the test suite runs in Node with no DOM.

## Security notes

**Randomness.** Every random value comes from `crypto.getRandomValues`. `Math.random()` is never
used: it is a seeded PRNG that can be reconstructed from a handful of outputs, which would let an
attacker regenerate your "random" password. `randomInt` in `src/lib/random.ts` uses rejection
sampling, discarding the incomplete top block of the 32-bit range instead of taking `value % max`.
Modulo alone would make low indices slightly more likely whenever `max` does not divide 2^32,
shrinking the real keyspace.

**Guaranteed coverage.** Every enabled class contributes at least one character, and the result is
then shuffled with the same unbiased shuffle. The trade-off is that small classes are
over-represented relative to their pool share: adding symbols bumps entropy less than the class
toggle suggests, because the "at least one symbol" rule pins a symbol into place. The entropy
figure reports the true pool size, so it stays honest about the ceiling even when the guarantee
skews the distribution.

**Entropy.** `log2(poolSize) * length` for passwords and `log2(listSize) * wordCount` for
passphrases, with words drawn *with replacement* so the formula stays exact. Tiers are under 50
bits weak, 50-70 fair, 70-100 strong, and 100+ excellent.

**Clipboard.** Copying is deliberate and temporary. After 30 seconds the app reads the clipboard
back and clears it only if it still holds what was copied, so it cannot destroy something you
copied yourself in the meantime. A visible countdown shows the remaining time. If reading the
clipboard is blocked (some browsers require a permission or a user gesture), the app falls back to
an unconditional clear rather than leaving the password there indefinitely.

**Hashing.** `hashSha256` exists as a teaching counter-example, not as something to reuse: it is
unsalted and fast by design, so the same password always produces the same digest and a GPU tries
billions of candidates per second. The salted functions draw their salt from `getRandomValues` on
every call. bcrypt needs exactly 16 printable ASCII characters and gets them from its own alphabet
via `randomInt`; Argon2id gets 16 random bytes. Argon2id runs with `parallelism: 1` because
hash-wasm is single-threaded in the browser, and memory is expressed in KiB as the API expects.

**Storage.** Nothing is persisted. Dark mode follows `prefers-color-scheme` and is only remembered
for the current page view; the checker never writes the password it analyses anywhere.

**Bundle.** The checker pulls in zxcvbn's dictionaries (~1.7 MB) and the hashing tab loads a WASM
binary (~72 kB). Both are split with `React.lazy` behind a `Suspense` boundary and fetched on the
first visit to their tab, so the initial load stays around 165 kB of JavaScript. A tab, once
opened, stays mounted so its input survives switching away.

## Testing

`npm test` runs 49 tests across five files: generator rules and charset coverage, look-alike
exclusion, passphrase construction, rough output uniformity, entropy, duration formatting, the
strength analysis (score, pattern detection, crack-time ordering), and the hash wrappers (known
SHA-256 vector, bcrypt and Argon2id round-trips through their verifiers, per-call salt
uniqueness).

## Deliberate omissions

`noUncheckedIndexedAccess` is left off: the indexing in `random.ts` already handles the `undefined`
case explicitly, and turning it on would mostly produce noise elsewhere. Strict mode,
`noUnusedLocals`, `noUnusedParameters` and `verbatimModuleSyntax` are all on.
