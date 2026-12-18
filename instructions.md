# Bitcoin Core (testnet4) Instructions

This package runs Bitcoin Core connected to the Bitcoin testnet4 network. It is intended for development and testing. Funds on testnet4 have no real value.

## First-time setup

1. Start Bitcoin Core. It will begin downloading and checking the testnet4 blockchain. The first sync can take a long time depending on your hardware and internet connection.
2. You can leave the defaults in place, or use the settings actions to adjust networking, memory use, indexes, and RPC behavior.
3. Use **Runtime Information** to follow sync progress and see the current peer count and block height.

## Actions

- **Mempool Settings** - Adjust how pending transactions are stored and handled.
- **Peer Settings** - Adjust peer connections and optional Tor or I2P networking. Choose **Connect** to restrict outbound connections to manually entered peers. An empty Connect list disables automatic outbound connections.
- **RPC Settings** - Adjust how Bitcoin Core accepts RPC requests. Bitcoin accepts up to 64 RPC and REST connections by default. Raise the limit if dependent services stall because the connections are all in use.
- **Other Settings** - Manage indexes, pruning, wallet options, and performance settings.
- **Enable IPC** - Enable the local socket for compatible testnet4 mining services. Changing the setting restarts Bitcoin when it is running.
- **Runtime Information** - View sync progress, peers, and blockchain information. When IPC is enabled, this also shows the socket path.
- **Generate RPC User Credentials** - Create login details for an external application.
- **Delete RPC Users** - Remove credentials that are no longer needed.

The delete and reindex actions are recovery tools. Use them only when Bitcoin Core reports corrupted data or you understand the rebuild they will trigger. Reindexing can take a long time. When Bitcoin detects corrupt block data or a chainstate that needs rebuilding, StartOS may show a reindex task and keep Bitcoin stopped until you run it. If corrupt blocks keep returning, check the hardware, including memory and storage.

## RPC access

Open the **RPC Interface** to find the connection address. Use **Generate RPC User Credentials** to create a username and password for an external application. Do not share these credentials.

## Pruning

On storage below 20 GB, **Other Settings** requires a pruning target of at least 550 MiB. Bitcoin still validates every block and discards older block files. On larger storage, set pruning to 0 for an archival node. The RPC proxy can fetch a missing block on demand for services that read blocks over JSON-RPC. Services that need a local copy of the full chain require an archival node.

## Tor and I2P

Optional Tor and I2P networking can be managed under **Peer Settings**.

To accept incoming Bitcoin connections over Tor, use Tor 0.4.9.17:4 or later and add a Tor address to the **Peer** interface.

## Checking readiness

**Blockchain Sync** tracks the chain, while **Index Sync** tracks indexes used by connected services. A synced chain can still have an index catching up. **Peers** shows the current connection counts. If another service needs an index, wait for that index to finish before using it.

## Recovery and backups

The delete actions are available while Bitcoin is stopped. They remove only the selected testnet4 peer list or index. Removing an index makes the corresponding queries unavailable until rebuilding finishes. Keep these actions for corruption recovery.

Backups preserve wallets and settings but omit blockchain and index data. After restoring, allow time to download and rebuild that data before dependent services become ready.

## Documentation

- [Bitcoin Core documentation](https://bitcoincore.org/en/doc/)
- [Bitcoin Core RPC reference](https://bitcoincore.org/en/doc/32.0.0/)
- [Configuration file](https://github.com/bitcoin/bitcoin/blob/32.x/doc/bitcoin-conf.md) — how Bitcoin Core reads `bitcoin.conf`.
- [Tor](https://github.com/bitcoin/bitcoin/blob/32.x/doc/tor.md) — peer connections over Tor.
- [I2P](https://github.com/bitcoin/bitcoin/blob/32.x/doc/i2p.md) — peer connections over I2P.
- [ZeroMQ](https://github.com/bitcoin/bitcoin/blob/32.x/doc/zmq.md) — block and transaction notifications.
- [Reducing traffic](https://github.com/bitcoin/bitcoin/blob/32.x/doc/reduce-traffic.md) — upload limits and blocks-only mode.
- [Managing wallets](https://github.com/bitcoin/bitcoin/blob/32.x/doc/managing-wallets.md) — creating, backing up, and restoring Bitcoin Core wallets.
