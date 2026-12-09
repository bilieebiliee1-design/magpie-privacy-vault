# Security and data handling

Magpie Privacy Vault is a personal, manually maintained masking-review casebook. It needs no host data-read permissions. Its only host persistence is its own plugin options. It cannot read request traffic, source values, masking history or the system clipboard; it does not change masking rules or call an external service.

**Review is not provenance.** A case describes what its author chose to record; “Reviewed” is a reversible personal status, not a host assertion, immutable audit event, redaction-policy change or proof of deletion. Ordinary records (including 0.2.0 records) remain unclassified. A case defaults to no original at all. To keep one, the author explicitly selects that option and types or pastes one value. If the author uses stock Magpie’s per-value Copy, clipboard history and other applications may retain it.

**Forgetting has a narrow scope.** After confirmation, forgetting clears the separate original from the active case while retaining its title, note, status and tags. Clearing the original is not a scan or edit of other fields: sensitive text manually entered in a title or note remains there. The saved profile still needs an explicit, confirmed save. Later snapshots of the updated workspace contain no copy in the original field; earlier exports, other processes, host/OS backups, clipboard copies and source data are unaffected. A case without an original makes no historical claim about whether it ever had one. Trash retains the entire item until explicitly purged and saved.

## Where information is visible

| Place | What can be visible |
| --- | --- |
| Host plugin options, encrypted export or a copy of either | Envelope format/version and ciphertext size are visible. A v2 envelope written by this plugin indicates at least one review case; the contents, individual states and number of cases are not plaintext. A copied envelope permits offline passphrase guessing. |
| Unlocked plugin page | The records needed for display or editing are decrypted in page memory. Browsing does not reveal originals on screen. The passphrase prompt for an individual reveal is an additional check, not protection against hostile code inspecting an already-unlocked page. |
| Screen, system clipboard, dev tools or an untrusted host | Anything the user or page puts there may be observed. Locking hides the UI; JavaScript cannot promise forensic memory erasure. Magpie itself, the OS, browser and their update channels must be trusted. |

## Encryption and local access

Both v1 and v2 encrypt the complete record list, including names, tags, originals, IDs, dates and trash state. v2 also encrypts notes and review state. An empty or ordinary-only collection uses v1. Any case, including a trashed one with no original, selects v2. Only a newer plugin supporting v2 can reopen that snapshot; export and verify a separate v1 backup before upgrading from 0.2.0. The key is derived using PBKDF2-HMAC-SHA-256 with 600,000 iterations and a random 16-byte salt. AES-256-GCM uses a fresh random 96-bit nonce and a 128-bit tag for each encrypted snapshot. Format information is authenticated. The envelope size is not padded. A passphrase has 12–256 Unicode code points, without trimming or normalization. No passphrase hashing setting can rescue an easily guessed passphrase.

Web Crypto and a local hostname (`localhost`, `127.0.0.1`, `[::1]` or the native host identifier `wails.localhost`) are required. This is not proof that an operator has not forwarded a loopback listener. Do not expose the host through a shared listener or reverse proxy. A recognized native identifier is not evidence of OS-specific testing.

Revealing one record has a 15-second time limit, and hiding the plugin conceals it immediately. Manual lock, five minutes of inactivity, or Magpie hiding the page also locks the workspace. Pending record changes and unfinished entry or finding forms are encrypted in page-session memory before the live session is released. Draft recovery needs the passphrase and the **same surviving page**. These drafts do not go into host options, browser storage or portable exports. Reload, tab close or host restart discards them. If the browser cannot seal a draft, do not assume it locked successfully: return to the page, save or export accepted records, and retry. JavaScript cannot guarantee zeroization of old values.

## Protect and recover a vault

* Keep a long, unique passphrase separately. No administrator or recovery service can reset it for existing encrypted copies.
* Commit edits with **Save** and verify success. Use one editor at a time. Stale and over-capacity writes are refused; a timeout or missing acknowledgement is an **unknown outcome**. Preserve an encrypted export, then reopen the profile to check before submitting another write. Magpie’s options store does not provide an atomic conditional update across clients; cooperating pages can coordinate only when they share an available Web Lock.
* Store more than one tested **encrypted** backup if the records matter. Use **Verify backup** to decrypt a copy into a separate temporary session and report only record counts without merging, replacing or saving any records. Rehearse an actual import in an independent profile separately. Never use a production vault as a test fixture. Check an export before uninstalling the plugin, resetting its options, replacing a saved vault or purging an entry.
* Rotation sets up a new salt and key for the current session. **Save again** to persist a new encrypted snapshot under the new passphrase. It does not revoke earlier exports or the ability of someone who already knows the old passphrase to open those copies. Purge does not erase old backups, running processes, storage snapshots or media.
* Zero declared read permissions means **no access to Magpie’s protected data feeds**. It does not mean the page cannot read its own settings, handle user-entered plaintext, or that an untrusted Magpie host is safe. Review your host’s own profile backup or synchronization settings if you need storage to stay on one machine.

## Reporting

For a suspected vulnerability, use the repository’s private reporting channel if it is available. Otherwise ask the maintainer for a private contact without posting sensitive details. For an ordinary bug, include the plugin version, Magpie version, OS/browser, the action that failed, and expected versus actual behavior using fictional records.

Never attach real entries, a passphrase, a host sign-in link, recorded network traffic, screenshots of revealed content, the full host profile or an encrypted production export. A successful synthetic test is not a security audit, a production durability guarantee, or proof of native Windows/macOS behavior.
