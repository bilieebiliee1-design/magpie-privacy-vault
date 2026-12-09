# Validation notes

The patch was replayed from the exact upstream revision in UPSTREAM_REVISION in a clean worktree. The resulting Git tree matched PATCH_SOURCE_REVISION. Publication was not required to run these checks.

- **SQLite, 50,000 synthetic metadata rows:** rare-tag median 27.57 → 0.39 ms; missing-tag 29.41 → 0.022 ms; status 4.35 → 0.19 ms. Common-tag lookup changed 0.43 → 0.49 ms. Unindexed substring misses still scan metadata. These are store calls, not remote request timings.
- **Browser, 100,000 virtual metadata records:** Chromium and WebKit each navigated 11 pages, never retained more than 30 live rows, reused cached page transitions and made zero raw-value requests. The catalog service was a fixture, not SQLite.
- **Capture:** 11 native/loopback capture checks and five focused cases repeated 30 times each passed. The synthetic saturated-queue path recorded no allocations in the benchmark; the archive worker still probes its local store off the request path.
- **Storage and diagnostics:** Go storage and vet checks passed. The maintenance test opens a read-only diagnostic, detects an unconfigured archive without writing, runs a bounded SQLite check and verifies a backup from a store with index statistics. It checks that the report does not reveal record contents, labels or keys.
- **Compiled web release:** the Linux Chromium run passed all six acceptance groups covering sign-in, multiline values, interrupted requests, retry guidance, backup verification, and recovery in an isolated profile.
- **Interface:** four tested widths, display density and column controls, keyboard and mobile selection, and secure defaults for original-data display. Only synthetic data appears in the screenshots.

The raw comparison outputs are in benchmarks/. Tests use a Linux cloud host. They do not establish production latency, guaranteed lossless capture, zero maintenance, independent cryptographic audit, or native macOS and Windows compatibility. Keep tested encrypted backups and pay attention to archive health and disk headroom.
