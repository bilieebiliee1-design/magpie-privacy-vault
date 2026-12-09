# Build and verify

Build from source in this folder with Node.js 24 and npm. The build bundles local CSS into the page and uses classic relative scripts for compatibility with Magpie's Content Security Policy. There are no application dependencies and no network calls in the page code.

```sh
npm run build
npm test
npm pack --dry-run
```

`npm test` runs synthetic cryptography, validation and record-lifecycle tests, including 2,000 records, maximum UTF-8 value lengths, nonce changes, tampering, wrong passphrase, rotation, and lock during a pending reveal.

## Stock host acceptance

Set `MAGPIE_TEST_BIN` to an **unmodified** Magpie executable and make Playwright and your browsers available to Node. Neither is needed at runtime. The harness uses a throwaway profile, installs the real plugin, signs in to local Magpie WebUI, and operates the sandboxed iframe through ordinary buttons and keyboard input.

```sh
MAGPIE_TEST_BIN=/absolute/path/to/magpie node tests/stock-capabilities.cjs "$PWD"
MAGPIE_TEST_BIN=/absolute/path/to/magpie node tests/stock-vault.cjs "$PWD"
MAGPIE_TEST_BIN=/absolute/path/to/magpie MAGPIE_TEST_BROWSER=webkit node tests/stock-vault.cjs "$PWD"
MAGPIE_TEST_BIN=/absolute/path/to/magpie node tests/stock-scale.cjs "$PWD"
```

Use synthetic inputs only. The sandbox does not allow forms to submit natively or allow arbitrary downloads. The controller intercepts local button clicks and Enter, and portable backups use selectable ciphertext. Test a backup by reopening it before trusting it.

The tested host source revision is [`69130e5`](https://github.com/yetone/magpie/commit/69130e5f5782055d32298b9fa3309b6d136ab993), built on Linux as a stock headless WebUI. These checks do not establish native desktop support on any operating system, simultaneous edit safety, or independent security certification.

The release candidate passed installed WebUI checks in Linux Chromium 149 and WebKit 26.5. These cover restarting the Magpie process and reopening the archive, rejecting bad passphrases or modified ciphertext, file/text backup recovery, and keeping originals out of persistent options. The separate `stock-scale.cjs` fixture opens 2,000 synthetic records with 25 live rows at a time and checks that stale or over-capacity saves leave a previously saved archive unchanged; a 2,000-record import is not a claim that the small profile storage limit supports 2,000 records. The English and Chinese layouts were checked at 320px, tablet and desktop widths with keyboard navigation.
