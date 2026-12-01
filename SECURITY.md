# Security

## What Flowra stores

Everything lives in `localStorage` on the device, under the key `flowra.v2`. There is no
server, no API, no analytics and no third-party script other than the Google Fonts
stylesheet. If you turn on cloud sync in a fork, that changes — document it.

Local accounts (optional) store a salted SHA-256 hash of the passphrase via WebCrypto.
No plaintext passphrase is ever written. This is a local convenience gate, not
end-to-end encryption: anyone with access to the browser profile can read the records.

## Reporting a problem

Please use GitHub’s **private vulnerability reporting** (Security → Report a
vulnerability) rather than a public issue, and do not attach real cycle data. Expect an
acknowledgement within a few days; this is a side project, not a staffed product.

## Out of scope

- Someone with physical access to an unlocked device reading `localStorage`.
- Browser extensions with storage permissions on the page.
- The accuracy of any prediction — see [docs/LIMITATIONS.md](docs/LIMITATIONS.md).
