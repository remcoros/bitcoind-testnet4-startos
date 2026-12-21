# Bitcoin Core (testnet4) on StartOS

> Everything not listed here behaves as upstream Bitcoin Core. See the Documentation section of `instructions.md` for upstream documentation.

This package runs a Bitcoin testnet4 node independently of the mainnet Bitcoin package. Its service ID is `bitcoind-testnet`.

## Table of Contents

- [Image and Container Runtime](#image-and-container-runtime)
- [Volume and Data Layout](#volume-and-data-layout)
- [File Models](#file-models)
- [Dependencies](#dependencies)
- [Network Access and Interfaces](#network-access-and-interfaces)
- [Installation and First-Run Flow](#installation-and-first-run-flow)
- [Actions](#actions)
- [Tasks](#tasks)
- [Health Checks](#health-checks)
- [Backups and Restore](#backups-and-restore)
- [Limitations and Differences](#limitations-and-differences)
- [Quick Reference for AI Consumers](#quick-reference-for-ai-consumers)

## Image and Container Runtime

The custom Debian image downloads the upstream Guix-built binaries. The build verifies the archive checksum against attestations from at least five distinct pinned release signers. Bitcoin runs `bitcoind` by default and switches to `/opt/bitcoin/libexec/bitcoin-node` when IPC is enabled. Both allow five minutes for shutdown. Starts after `fullySynced` is set, other than a reindex, run with `MALLOC_ARENA_MAX=1`, per Core's `doc/reduce-memory.md`.

Additional images supply the RPC proxy, Python for RPC credential generation, and the embedded I2P router. Bitcoin supports x86_64, aarch64, and riscv64; the I2P image uses emulation where no native image exists.

## Volume and Data Layout

The `main` volume mounts at `/root/.bitcoin`. It contains `bitcoin.conf` and package state in `store.json`. Network data, indexes, wallets, peer state, and the RPC cookie live below `testnet4/`. The `i2pd` volume mounts at `/home/i2pd` and retains the router identity and configuration. The `public` volume is not mounted by Bitcoin; it holds copies of the RPC cookie and the `prune` setting for dependents, and is not backed up.

Keep the volume root and the network directory distinct when diagnosing missing data: the cookie is `/root/.bitcoin/testnet4/.cookie`, and the transaction index is `/root/.bitcoin/testnet4/indexes/txindex`.

**RPC dependents mount the `public` volume (`rpcVolumeId`) read-only.** The `publish-rpc` oneshot writes `.cookie` (`rpcCookieName`, mode 0600) and `prune` (`rpcPruneName`, Bitcoin's `prune` setting, `0` when unpruned) at the volume root each time Bitcoin becomes ready, each through a temp file and a rename. The published cookie is removed at the start of every run and stays absent until publication. Mount the directory so the dependent sees replacements after a restart.

**IPC dependents mount only the `ipc` subpath of `main`, read-only.** When IPC is enabled, Bitcoin binds `unix:/root/.bitcoin/ipc/bitcoin-core.sock`. Mounting the directory makes the current socket visible after a restart and leaves the rest of `main`, including wallets, private.

## File Models

Configuration actions read and merge `bitcoin.conf`, preserving unknown keys and other sections. The package enforces `chain=testnet4` and writes the active network configuration inside `[testnet4]`. A custom parser and writer preserve quotes, backslashes, equals signs, and semicolons as Bitcoin reads them. Text containing a line break or `#` cannot be written as a single Bitcoin configuration value.

Bitcoin Core defaults to 200 peer connections. The package raises explicit values below 53 to leave enough room for a whitelisted `peer-local` connection under Core's default inbound transaction relay quota.

The package writes `rpcmaxconnections=64` when the setting is absent. A value set in RPC Settings persists. Idle keep-alive connections count against the limit for both RPC and REST until `rpcservertimeout` expires.

An empty Connect list disables automatic outbound connections. The model accepts `connect=` and `connect=0` and writes the empty restriction as `noconnect=1`. Hand-written `addnode` entries are preserved while an existing Connect configuration is saved. In a list of mixed directives, `noconnect=1` clears earlier targets and later `connect` entries still apply. Core treats `noconnect=0` as a target. The model preserves it while the visible Connect list is unchanged.

`store.json` retains reindex requests, sync-notification state, and the IPC setting. `i2pd.conf` is a typed model on the I2P volume. Upgrades retain I2P bandwidth and transit settings. New configurations use the current router defaults.

## Dependencies

Tor is optional. The package requires Tor `0.4.9.17:4` or later when Onlynet includes onion or the **Peer** interface advertises an onion address. Its SOCKS endpoint is resolved through the StartOS bridge. Losing Tor does not change an explicit `onlynet` restriction into unrestricted networking.

## Network Access and Interfaces

StartOS controls where exported interfaces are reachable. The package keeps its testnet ports separate from mainnet:

| Interface                   | Container port | Preferred external port | Behavior                                                |
| --------------------------- | -------------- | ----------------------- | ------------------------------------------------------- |
| RPC (`rpc`)                 | 48332          | 48332                   | JSON-RPC through the proxy on archival and pruned nodes |
| Peer (`peer`)               | 58333          | 48333                   | Public P2P listener, IPv4 and IPv6                      |
| I2P console (`i2p-console`) | 7070           | Assigned by StartOS     | Optional router console                                 |

Private bindings without exported interfaces provide direct RPC/REST on host `rpc-local`, port 58432, whitelisted P2P on `peer-local`, port 58334, and, when enabled, ZMQ on host `zmq`: hash and raw block notifications on 38332, transaction and sequence notifications on 38333. ZMQ has no authentication and carries the node's own transactions as it broadcasts them, so it never gets an exported interface. Dependent services should resolve these through StartOS rather than inventing hostnames or assuming host ports.

StartOS Tor manages the **Peer** interface's onion addresses. The package disables Bitcoin Core's automatic onion service with `-listenonion=0`. Core uses Tor SOCKS for outbound onion peers.

`bitcoin.conf` enforces `discover=0`, which keeps bitcoind from announcing the IP its peers see it at: it would pair that IP with the container port 58333 rather than the host's 48333. The node advertises a clearnet address only through `externalip`, which carries the published port.

At initialization the package asks Tor to forward the **Peer** interface's onion connections to port 58335 on the `peer` host. Tor keeps each hostname and uses the original binding's preferred external port, 48333 for Testnet4. An existing onion on a different port can move to 48333. The `onion-relay` daemon uses `socat` to pass connections to the Bitcoin subcontainer's loopback listener at `127.0.0.1:58336=onion`. `tini -g` sends shutdown signals to the relay and its per-connection children as a group. Core recognizes peers on this listener as onion peers and withholds its public IP announcement from them. The 58335 binding has no exported interface and is reachable by other services on the shared StartOS bridge.

Core sees every relayed connection as originating from `127.0.0.1` and exempts those connections from automatic discouragement. An explicit ban covering that address blocks all relayed peers. To disconnect one connection via RPC, use `disconnectnode` with the peer ID.

If target registration fails, the init log records the failure. Bitcoin retries when the Tor manifest changes or Bitcoin initializes again. The package clears its saved target on uninstall and rollback. While registration is pending or the relay binding is missing or disabled, Tor can forward to the ordinary peer listener if that binding is enabled and exported. Bitcoin can announce its public IP address to peers arriving through that path.

The exported RPC proxy forwards generated `rpcauth` credentials and follows cookie rotation. On pruned nodes it can fetch missing blocks from peers; archival nodes use ordinary forwarding. The public RPC interface does not expose Bitcoin's unauthenticated REST API. ZMQ listens on IPv6 with dual-stack support.

## Installation and First-Run Flow

Initialization seeds defaults, registers interfaces, and resolves dependencies. New installations use a RAM-scaled database cache and batch size. The package removes those temporary settings after initial synchronization. Storage below 20 GB defaults to pruning and requires a target of at least 550 MiB in Other Settings and dependent Auto-Configure. Pruning disables the transaction index. Embedded I2P is enabled by default and can be disabled in Peer Settings.

Bitcoin starts with the testnet4 configuration and RPC cookie. The proxy starts after Bitcoin's RPC listener becomes available; at the same point `publish-rpc` copies the cookie and the `prune` setting to the `public` volume. Initialization converts older INI-encoded configuration on the version edge without clearing blockchain data or credentials.

## Actions

Configuration actions merge their selected settings and restart the daemon when needed. RPC credential actions create or remove `rpcauth` entries; the hidden dependent-service action accepts a provided username/password. Dependent Auto-Configure can alter only its declared configuration fields and cannot overwrite raw authentication or peer settings.

Enable IPC (`ipc`, input `{ enableIpc: boolean }`) toggles the experimental mining IPC socket. It defaults to off. Changing the setting restarts a running service. Runtime Information reads network and blockchain RPCs and displays the socket path when IPC is enabled.

Reindex Blockchain requests a full rebuild on the next daemon run. Reindex Chainstate rebuilds validation state and is unavailable on pruned nodes. Both can take substantial time. Stopped-service recovery actions remove the testnet peer list or a selected transaction, coinstats, or block-filter index. Bitcoin rebuilds an index after deletion if it is enabled.

Recovery actions operate inside `testnet4/`; they do not clear wallets or configuration.

## Tasks

Dependent services may create a task to enable IPC or configure pruning, indexes, ZMQ, or other supported fields. The package itself does not request interactive setup before starting. A configured onion-only node requires its Tor dependency.

When bitcoind exits on a diagnostic listed in `startos/fatalErrorMessages.json`, the package raises a critical task for the reindex that repairs it: Reindex Blockchain for a corrupt or unreadable block or a corrupted block database, Reindex Chainstate for an unsupported chainstate format or a failed replay on an unpruned node. A critical task holds the service stopped instead of letting it restart into the same error. Core's generic advice to reindex, which also follows a clock error, does not raise a task. Running Reindex Blockchain clears a pending Reindex Chainstate task, enabling pruning clears one, and a chainstate rebuild is never launched in prune mode; if Core rejects one anyway (pruning from an `includeconf` file), the task asks for Reindex Blockchain. A reindex action restarts Bitcoin only when it is running; one held stopped by a task starts on its own once the task clears. If a Reindex Chainstate task survives enabling pruning, its action points the user to Reindex Blockchain instead of queuing a rebuild.

## Health Checks

RPC readiness verifies the cookie and private listener; RPC Proxy checks the exported listener. Blockchain Sync reports headers, blocks, catch-up progress, or Bitcoin's startup step. Index Sync reports enabled indexes separately from blockchain synchronization, and Peers reports inbound/outbound connection counts.

I2P authenticates to the embedded router's control API and refreshes its token when the router rejects it after an expiry or restart. The check reports startup progress until the router supplies a usable status. I2P diagnostics filter known routine router chatter and retain authentication errors. Tor and Clearnet checks report configured transport availability and published addresses. Peers and Runtime Information show the current inbound and outbound counts.

## Backups and Restore

Backups retain configuration, wallet files, package state, and I2P identity. They exclude the blockchain, chainstate, indexes, cookies, and disposable I2P network data; the `public` volume is not backed up. Exclusions cover the actual `testnet4/` data paths as well as legacy root blockchain paths, each anchored at the volume root so that no wallet is excluded for sharing a name with one; wallets inside `testnet4/`, and their journals, remain included.

A restored node must download and rebuild the excluded data. Restore replaces the saved wallet state, so wallet activity after the backup is not represented by that backup.

## Limitations and Differences

This package selects testnet4 and uses testnet ports, storage paths, and capacity defaults. It has no supported Core/Knots flavor-switching contract. Downloadable mainnet UTXO snapshots are unavailable. Testnet coins have no monetary value.

The I2P router shares the service lifecycle. The RPC proxy is always present and handles JSON-RPC only. Builds on non-x86 architectures do not establish runtime validation on those architectures.

## Quick Reference for AI Consumers

```yaml
package_id: bitcoind-testnet
image: custom Dockerfile with verified upstream release binaries
architectures: [x86_64, aarch64, riscv64]
subcontainers: [bitcoind-sub, proxy-sub, i2pd-sub]
volumes:
  main: /root/.bitcoin # IPC dependents mount only the ipc subpath read-only
  i2pd: /home/i2pd
  public: null # not mounted by bitcoind; dependents mount it read-only (rpcVolumeId)
file_models: [bitcoin.conf, store.json, i2pd.conf]
startos_managed_env_vars:
  - MALLOC_ARENA_MAX # the node daemon only, once synced and not reindexing
dependencies: [tor]
interfaces:
  rpc: { type: api, port: 48332 }
  peer: { type: p2p, port: 48333 } # container 58333, Tor forwards to the bridge-only relay on 58335
  # zmq: no interface; 38332 and 38333 bridge-only, bound only when ZMQ is enabled
  i2p-console: { type: ui, port: 7070 }
actions:
  [
    mempool-config,
    peers-config,
    rpc-config,
    other-config,
    generate-rpcuser,
    delete-rpcauth,
    ipc,
    runtime-info,
    autoconfig,
    generate-rpc-dependent,
    reindex-blockchain,
    reindex-chainstate,
    delete-peers,
    delete-txindex,
    delete-coinstats-index,
    delete-block-filter-index,
  ]
tasks:
  [
    dependent autoconfiguration,
    reindex-blockchain (critical),
    reindex-chainstate (critical),
  ]
health_checks:
  [bitcoind, proxy, sync-progress, index-sync, peers, i2pd, tor, clearnet]
backup_volumes: [main, i2pd]
```
