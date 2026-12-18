# Security Policy

This policy covers the Bitcoin Core Testnet4 package for StartOS, including
its code, any patches it carries, and how it configures and runs Bitcoin
Core.
For vulnerabilities in Bitcoin Core itself, follow
[Bitcoin Core’s security policy](https://bitcoincore.org/en/security-advisories/).

## Reporting a vulnerability

Use either of these private channels to reach the maintainer. If you are unsure
whether the package caused the problem, report it here privately.

- [Private GitHub form in `remcoros/bitcoind-testnet4-startos`](https://github.com/remcoros/bitcoind-testnet4-startos/security/advisories/new)
- [Email remcoros@proton.me](mailto:remcoros@proton.me)

For sensitive information sent by email, consider encrypting your report with the
[OpenPGP public key](https://mail-api.proton.me/pks/lookup?op=get&search=remcoros@proton.me).
Verify its fingerprint before encrypting.

`9281 B7A6 163B 4FA1 BADA 01BE 9C08 566E B462 AC5F`

Please keep the details out of public issues, pull requests, and discussions.
Remove Bitcoin RPC credentials, private keys, and wallet data from any logs
or examples.
For bugs with no security or privacy impact, open a
[regular GitHub issue](https://github.com/remcoros/bitcoind-testnet4-startos/issues/new/choose).

### What to include

- The exact package version shown in StartOS and the Bitcoin network affected.
- What an attacker could do and what access they would need.
- Steps to reproduce the problem, ideally from a fresh install.
- Whether you would like credit in the release notes and which name to use.

## Supported Versions

Security fixes are provided for the latest package release on this branch. Users should upgrade to receive them.

These disclosure rules also apply to automated tools and AI agents. Keep
suspected vulnerability details and secrets out of public or committed output
before coordinated disclosure.
