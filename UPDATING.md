# Updating the upstream version

The `bitcoind` image is built from `Dockerfile`, which downloads the upstream release tarball from `bitcoincore.org` and verifies `SHA256SUMS.asc` against the release signers pinned in `PINNED_FINGERPRINTS`. This branch tracks **Bitcoin Core 32.x** on testnet4.

## Determining the upstream version

- **Bitcoin Core 32.x** — [bitcoin/bitcoin](https://github.com/bitcoin/bitcoin)
  - Latest published stable 32.x release tag:
    ```sh
    gh release list -R bitcoin/bitcoin --limit 50 --exclude-drafts --exclude-pre-releases \
      --json tagName -q '.[].tagName' | grep -E '^v32\.[0-9]+(\.[0-9]+)?$' | sort -Vr | head -1
    ```
  - Current pin: `VERSION` build-arg under `images.bitcoind.source.dockerBuild.buildArgs` in `startos/manifest/index.ts`.

## The i2pd image

Pinned as `images.i2pd.source.dockerTag` in `startos/manifest/index.ts`: `purplei2p/i2pd:release-<version>` on Docker Hub. Releases are at <https://github.com/PurpleI2P/i2pd/releases>.

The service-log filter (`startos/i2pdLogFilter.ts`) and test corpus (`test/i2pdLogFilter.test.ts`) match the exact wording of known i2pd messages. Compare both with the published Bitcoin packaging upstream when changing the image. Keep the patterns for earlier wording while a supported image still emits it.

## Applying the bump

1. Bump `VERSION` in `startos/manifest/index.ts` under `images.bitcoind.source.dockerBuild.buildArgs`.
2. If upstream rotated release signers, update `PINNED_FINGERPRINTS` in `Dockerfile` and refresh the keys in `assets/release-keys/`.
3. Confirm each release archive contains `libexec/bitcoin-node`, which the package uses when IPC is enabled.

## Other images

The RPC proxy is pinned in `images.proxy.source.dockerTag` to a published tag from [Start9Labs/btc-rpc-proxy](https://github.com/Start9Labs/btc-rpc-proxy/releases). Check testnet4 network detection, cookie rotation, and pruned-block fetching when changing that pin.

The Python helper is pinned in `images.python.source.dockerTag` to the official Alpine-based Python image. It runs only the Bitcoin RPC credential generator. Confirm all declared architecture manifests exist before updating either image.

## Reindex diagnostics

The image build fails with `MISSING FROM <binary>: <message>` when a binary lacks a diagnostic in `startos/fatalErrorMessages.json`. Check the corresponding error path in the release source. Update the diagnostic and its fixture in `test/fatalErrors.test.ts` if the wording changed; remove the entry if it no longer identifies a failure that warrants reindexing. The build checks for the string in the binary, not whether the daemon prints it to stderr.
