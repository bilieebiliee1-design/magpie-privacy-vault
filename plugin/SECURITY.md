# Security and data handling

`magpie-privacy-vault` is a manually populated notebook, not a request interceptor, password autofill tool or a viewer for Magpie’s masking history. It has no permission to read any of those data sources. Its only persistence channel is its own plugin options in the installed Magpie host. The page does not call an external service.

## Where information is visible

| Place | What can be visible |
| --- | --- |
| Host plugin options, encrypted export or a copy of either | The encrypted envelope, format information and approximate size. Treat these as sensitive: an offline attacker can try passphrases. The plugin does not place labels, tags or originals there as plaintext. |
| Unlocked plugin page | The records needed for display or editing are decrypted in page memory. Browsing does not reveal originals on screen. The passphrase prompt for an individual reveal is an additional check, not protection against hostile code inspecting an already-unlocked page. |
| Screen, system clipboard, dev tools or an untrusted host | Anything the user or page puts there may be observed. Locking hides the UI; JavaScript cannot promise forensic memory erasure. Magpie itself, the OS, browser and their update channels must be trusted. |

## Encryption and local access

The v1 format encrypts the complete record list, including names, tags, values, IDs, dates and trash state. The key is derived using PBKDF2-HMAC-SHA-256 with 600,000 iterations and a random 16-byte salt. AES-256-GCM uses a fresh random 96-bit nonce and a 128-bit tag for each encrypted snapshot. Format information is authenticated. The envelope size is not padded. A passphrase has 12–256 Unicode code points, without trimming or normalization. No passphrase hashing setting can rescue an easily guessed passphrase.

Web Crypto and a local hostname (`localhost`, `127.0.0.1`, `[::1]` or the native host identifier `wails.localhost`) are required. This is not proof that an operator has not forwarded a loopback listener. Do not expose the host through a shared listener or reverse proxy. A recognized native identifier is not evidence of OS-specific testing.

Revealing one record has a 15-second time limit, and hiding the plugin conceals it immediately. With no pending edits, the workspace also locks after five minutes of inactivity or when Magpie signals that the page is hidden. Dirty workspaces skip automatic locking so an edit is not silently lost. Save or export and manually lock before leaving a device. Locking a dirty workspace requires confirmation to discard the pending changes; it is not a save.

## Protect and recover a vault

* Keep a long, unique passphrase separately. No administrator or recovery service can reset it for existing encrypted copies.
* Commit edits with **Save** and verify success. Use one editor at a time: Magpie’s plugin options are a whole-document store, not a transactional multi-user database.
* Store more than one tested **encrypted** backup if the records matter. Practice importing one in an independent profile. Never use a production vault as a test fixture. Check an export before uninstalling the plugin, resetting its options, replacing a saved vault or purging an entry.
* Rotation sets up a new salt and key for the current session. **Save again** to persist a new encrypted snapshot under the new passphrase. It does not revoke earlier exports or the ability of someone who already knows the old passphrase to open those copies. Purge does not erase old backups, running processes, storage snapshots or media.
* Zero declared read permissions means **no access to Magpie’s protected data feeds**. It does not mean the page cannot read its own settings, handle user-entered plaintext, or that an untrusted Magpie host is safe. Review your host’s own profile backup or synchronization settings if you need storage to stay on one machine.

## Reporting

For a suspected vulnerability, use the repository’s private reporting channel if it is available. Otherwise ask the maintainer for a private contact without posting sensitive details. For an ordinary bug, include the plugin version, Magpie version, OS/browser, the action that failed, and expected versus actual behavior using fictional records.

Never attach real entries, a passphrase, a host sign-in link, recorded network traffic, screenshots of revealed content, the full host profile or an encrypted production export. A successful synthetic test is not a security audit, a production durability guarantee, or proof of native Windows/macOS behavior.
