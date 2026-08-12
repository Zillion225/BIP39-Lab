# BIP-39 Educational Laboratory

This project is a local, visual explanation of the BIP-39 transformation:

`Random Source → Entropy → SHA-256 → Checksum → 11-bit Groups → Word Indices → Mnemonic`

It implements the real entropy-to-mnemonic algorithm in readable JavaScript without a cryptocurrency library. It supports 128-bit entropy / 12 words and 256-bit entropy / 24 words.

## Requirements

- Python 3
- A current browser with Web Crypto and `BigInt` support

There is no installation, package manager, build step, or internet requirement.

## How to run

From this project directory:

```bash
python3 server.py
```

Open [http://localhost:8080](http://localhost:8080).

To use another port, pass it as a number or with `--port`:

```bash
python3 server.py 9000
python3 server.py --port 9000
```

You can also use the launcher or an environment variable:

```bash
./run.sh 9000
BIP39_PORT=9000 python3 server.py
```

Then open `http://localhost:9000`. Valid port numbers are 1–65535.

On macOS or Linux, you can also run:

```bash
./run.sh
```

On macOS, double-clicking `start.command` is another option.

Stop the server by returning to the terminal and pressing `Ctrl+C`.

## Project pages

- `index.html` — entropy size and source selection, manual hex input, exact binary/hex/decimal output, and built-in test vectors
- `flow.html` — a detailed technical flow board with a branching entropy/checksum diagram, connected examples, 12/24-word switching, pan/zoom controls, Full Screen mode, and WebP download
- `process.html` — full SHA-256, checksum extraction, formula, combined bits, 11-bit groups, indices, words, and mnemonic
- `breakdown.html` — one row per 11-bit group, with entropy/checksum bit origin coloring
- `wordlist.html` — searchable local explorer for all 2,048 official English words and zero-based indices

The navigation state is kept only in `sessionStorage`, so it persists between pages in the same tab and is removed when the session is cleared.

## Random sources

- **Math.random()** is included only to demonstrate general-purpose pseudorandom generation. It is not cryptographically secure.
- **Web Crypto API** uses `crypto.getRandomValues()` to obtain cryptographically strong pseudorandom bytes through browser and operating-system randomness facilities.
- **Manual Entropy** accepts exactly 32 hexadecimal characters for 12 words or 64 for 24 words.

Physical or true random number generators derive entropy directly from physical phenomena. This browser application does not directly implement one.

## BIP-39 scope

The implementation ends at the BIP-39 mnemonic. It does not implement a BIP-39 passphrase, PBKDF2 seed derivation, private keys, or addresses. SHA-256 uses the native Web Crypto API. The official English list is stored unchanged in `assets/js/bip39-english.js`, and jQuery is stored locally in `assets/js/jquery.min.js`.

## Process flow

The Entropy page includes a live overview that changes with the selected source and mnemonic size. In summary:

1. Create 16 or 32 bytes with `Math.random()`, `crypto.getRandomValues()`, or manual hexadecimal input.
2. Preserve those bytes as exactly 128 or 256 entropy bits.
3. SHA-256 the original entropy bytes.
4. take the first 4 or 8 hash bits as the checksum and append them to the entropy.
5. Split the resulting 132 or 264 bits into 12 or 24 groups of 11 bits.
6. Convert each group to index 0–2047 and map it to the local BIP-39 word list.

The Flow Chart page uses the correct technical terminology and gives each stage enough space to explain its input, operation, output, formula, constraints, and a connected example. Its branching layout makes the most important relationship explicit: the original entropy is preserved and sent directly to the append step, while a separate SHA-256 branch produces only the short checksum suffix. The remaining path covers 11-bit grouping, decimal indices, official word-list lookup, and the final mnemonic. Examples use the current session when available or the official all-zero teaching vector otherwise.

Drag the board to move, scroll to zoom, use **Fit Flow** to see the entire path, or open **Full Screen** for an unrestricted teaching view. **Download .webp** creates a 3200 × 2520 image containing the current 12- or 24-word technical example entirely inside the browser.

The BIP-39 Process page begins with a compact six-step overview using the current entropy values, followed by the complete binary, hash, checksum, groups, indices, and mnemonic details.

## Security warning

This is teaching software. Do not use any mnemonic produced here to secure real cryptocurrency or funds, and never share a real recovery phrase with anyone.

## Known test vectors

The Entropy page includes one-click loaders for both all-zero vectors:

- 128-bit zero entropy → `abandon` repeated eleven times, followed by `about`
- 256-bit zero entropy → `abandon` repeated twenty-three times, followed by `art`

## Project structure

```text
.
├── index.html
├── flow.html
├── process.html
├── breakdown.html
├── wordlist.html
├── server.py
├── run.sh
├── start.command
├── README.md
└── assets
    ├── css/styles.css
    └── js
        ├── jquery.min.js
        ├── bip39-english.js
        ├── bip39.js
        ├── storage.js
        ├── common.js
        ├── entropy-page.js
        ├── flowchart-page.js
        ├── process-page.js
        ├── breakdown-page.js
        └── wordlist-page.js
```

All files are served from `127.0.0.1`. There are no analytics, cookies, external APIs, runtime downloads, or network requests beyond loading these local files.
