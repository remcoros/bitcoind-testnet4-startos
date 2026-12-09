const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { mkdtemp, readFile, rm, writeFile } = require('node:fs/promises')
const { tmpdir } = require('node:os')
const { join } = require('node:path')
const { test } = require('node:test')
const ts = require('typescript')

require.extensions['.ts'] = (module, filename) => {
  module._compile(
    ts.transpileModule(readFileSync(filename, 'utf8'), {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
      },
      fileName: filename,
    }).outputText,
    filename,
  )
}

const { bitcoinConfFile } = require('../startos/fileModels/bitcoin.conf.ts')
const { autoconfig } = require('../startos/actions/config/autoconfig.ts')
const {
  i2pdConfFile,
  readI2pControlPassword,
} = require('../startos/fileModels/i2pd.conf.ts')

const testnet4Config = (settings, defaults = '') =>
  `chain=testnet4\n${defaults}[testnet4]\n${settings}`

for (const setting of ['connect=', 'connect=0', 'noconnect=1', 'noconnect=']) {
  test(`${setting} disables automatic peers across unrelated writes`, async (t) => {
    const dir = await mkdtemp(join(tmpdir(), 'bitcoin-conf-'))
    t.after(() => rm(dir, { recursive: true, force: true }))
    const path = join(dir, 'bitcoin.conf')
    const conf = bitcoinConfFile.withPath(path)
    await writeFile(path, testnet4Config(`${setting}\n`))

    const { connectpeer } = await conf.read().once()
    assert.equal(connectpeer.selection, 'connect')
    assert.deepEqual(connectpeer.value.peers, [])

    await conf.merge({}, { dbcache: 512 })
    const text = await readFile(path, 'utf8')
    assert.match(text, /^noconnect=1$/m)
    assert.doesNotMatch(text, /^connect=/m)
    assert.equal((await conf.read().once()).connectpeer.selection, 'connect')

    await conf.merge(
      {},
      {
        connectpeer: { selection: 'addnode', value: { peers: [] } },
      },
    )
    assert.doesNotMatch(await readFile(path, 'utf8'), /^(?:no)?connect=/m)
  })
}

test('the first boolean is used and a blank value enables it', () => {
  const parsed = bitcoinConfFile.validate(
    bitcoinConfFile.readData(
      testnet4Config('persistmempool=\npersistmempool=0\n'),
    ),
  )
  assert.equal(parsed.persistmempool, true)
  assert.match(bitcoinConfFile.writeData(parsed), /^persistmempool=1$/m)
})

for (const settings of [
  'noblocksonly=0\nblocksonly=0\nblocksonly=1\n',
  'blocksonly=0\nnoblocksonly=1\nblocksonly=1\nblocksonly=0\n',
]) {
  test(`preserves Blocks Only on merge (${JSON.stringify(settings)})`, async (t) => {
    const dir = await mkdtemp(join(tmpdir(), 'bitcoin-conf-'))
    t.after(() => rm(dir, { recursive: true, force: true }))
    const path = join(dir, 'bitcoin.conf')
    const conf = bitcoinConfFile.withPath(path)
    await writeFile(path, testnet4Config(settings))

    assert.equal((await conf.read().once()).blocksonly, true)
    await conf.merge({}, { dbcache: 512 })

    const text = await readFile(path, 'utf8')
    assert.deepEqual(text.match(/^(?:no)?blocksonly=.*$/gm), ['blocksonly=1'])
  })
}

test('a final scalar negation survives an unrelated merge but not an edit', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'bitcoin-conf-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const path = join(dir, 'bitcoin.conf')
  const conf = bitcoinConfFile.withPath(path)
  await writeFile(
    path,
    testnet4Config(
      'blocksonly=1\nnoblocksonly=1\n',
      'includeconf=other.conf\n',
    ),
  )
  await writeFile(join(dir, 'other.conf'), 'blocksonly=1\n')

  assert.equal((await conf.read().once()).blocksonly, false)
  await conf.merge({}, { dbcache: 512 })
  let text = await readFile(path, 'utf8')
  assert.match(text, /^includeconf=other\.conf$/m)
  assert.deepEqual(text.match(/^(?:no)?blocksonly=.*$/gm), ['noblocksonly=1'])

  await conf.merge({}, { blocksonly: true })
  text = await readFile(path, 'utf8')
  assert.deepEqual(text.match(/^(?:no)?blocksonly=.*$/gm), ['blocksonly=1'])
})

test('an inherited boolean stays in the default scope across unrelated saves', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'bitcoin-conf-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const path = join(dir, 'bitcoin.conf')
  const conf = bitcoinConfFile.withPath(path)
  await writeFile(
    path,
    testnet4Config('', 'noblocksonly=0\nincludeconf=other.conf\n'),
  )
  await writeFile(join(dir, 'other.conf'), '[testnet4]\nblocksonly=0\n')

  await conf.merge({}, { dbcache: 512 })
  const [defaults, network] = (await readFile(path, 'utf8')).split(
    '[testnet4]\n',
  )
  assert.match(defaults, /^includeconf=other\.conf$/m)
  assert.match(defaults, /^blocksonly=1$/m)
  assert.doesNotMatch(network, /^(?:no)?blocksonly=/m)

  await conf.merge({}, { blocksonly: false })
  const [editedDefaults, editedNetwork] = (await readFile(path, 'utf8')).split(
    '[testnet4]\n',
  )
  assert.doesNotMatch(editedDefaults, /^(?:no)?blocksonly=/m)
  assert.match(editedNetwork, /^blocksonly=0$/m)
})

test('Auto-Configure can pin a value that matches an inherited default', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'bitcoin-conf-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const path = join(dir, 'bitcoin.conf')
  const conf = bitcoinConfFile.withPath(path)
  await writeFile(
    path,
    testnet4Config('', 'txindex=1\nnoblocksonly=0\nincludeconf=other.conf\n'),
  )
  await writeFile(join(dir, 'other.conf'), '[testnet4]\ntxindex=0\n')
  t.mock.method(bitcoinConfFile, 'read', (...args) => conf.read(...args))
  t.mock.method(bitcoinConfFile, 'merge', (...args) => conf.merge(...args))

  const effects = { eventId: 'auto-configure-txindex' }
  const input = { txindex: true }
  await autoconfig.getInput({ effects, prefill: input })
  await autoconfig.run({ effects, input })

  const [defaults, network] = (await readFile(path, 'utf8')).split(
    '[testnet4]\n',
  )
  assert.match(defaults, /^blocksonly=1$/m)
  assert.doesNotMatch(defaults, /^txindex=/m)
  assert.match(network, /^txindex=1$/m)
  assert.doesNotMatch(network, /^blocksonly=/m)
})

test('a save removes an invalid default that the form discarded', () => {
  const parsed = bitcoinConfFile.validate(
    bitcoinConfFile.readData(testnet4Config('', 'blockfilterindex=typo\n')),
  )
  assert.doesNotMatch(bitcoinConfFile.writeData(parsed), /^blockfilterindex=/m)
})

test('enabling pruning writes an explicit transaction index override', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'bitcoin-conf-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const path = join(dir, 'bitcoin.conf')
  const conf = bitcoinConfFile.withPath(path)
  await writeFile(
    path,
    testnet4Config('notxindex=1\n', 'includeconf=other.conf\n'),
  )
  await writeFile(join(dir, 'other.conf'), 'txindex=1\n')

  await conf.merge({}, { prune: 550 })

  const text = await readFile(path, 'utf8')
  assert.match(text, /^prune=550$/m)
  assert.match(text, /^includeconf=other\.conf$/m)
  assert.deepEqual(text.match(/^(?:no)?txindex=.*$/gm), ['txindex=0'])
})

test('pruning pins txindex off even when the inherited default is off', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'bitcoin-conf-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const path = join(dir, 'bitcoin.conf')
  const conf = bitcoinConfFile.withPath(path)
  await writeFile(
    path,
    testnet4Config('', 'txindex=0\nincludeconf=other.conf\n'),
  )
  await writeFile(join(dir, 'other.conf'), '[testnet4]\ntxindex=1\n')

  await conf.merge({}, { prune: 550 })

  const [defaults, network] = (await readFile(path, 'utf8')).split(
    '[testnet4]\n',
  )
  assert.doesNotMatch(defaults, /^txindex=/m)
  assert.match(network, /^txindex=0$/m)
})

test('Core’s enabled block filter modes survive a save', () => {
  for (const [text, setting] of [
    ['blockfilterindex=\n', '1'],
    ['blockfilterindex=1\n', '1'],
    ['blockfilterindex=1\nblockfilterindex=basic\n', '1'],
    [
      'blockfilterindex=0\nnoblockfilterindex=1\nblockfilterindex=basic\n',
      'basic',
    ],
  ]) {
    const parsed = bitcoinConfFile.validate(
      bitcoinConfFile.readData(testnet4Config(text)),
    )
    assert.equal(parsed.blockfilters.blockfilterindex, true)
    const output = bitcoinConfFile.writeData(parsed)
    assert.deepEqual(output.match(/^(?:no)?blockfilterindex=.*$/gm), [
      `blockfilterindex=${setting}`,
    ])
  }
})

test('an unrelated merge keeps all-types block filtering with an include', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'bitcoin-conf-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const path = join(dir, 'bitcoin.conf')
  const conf = bitcoinConfFile.withPath(path)
  await writeFile(
    path,
    testnet4Config('blockfilterindex=1\n', 'includeconf=filters.conf\n'),
  )
  await writeFile(join(dir, 'filters.conf'), 'blockfilterindex=1\n')

  await conf.merge({}, { dbcache: 512 })

  const text = await readFile(path, 'utf8')
  assert.match(text, /^includeconf=filters\.conf$/m)
  assert.match(text, /^blockfilterindex=1$/m)
})

test('saving the Other Settings prefill preserves included settings', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'bitcoin-conf-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const path = join(dir, 'bitcoin.conf')
  const conf = bitcoinConfFile.withPath(path)
  await writeFile(path, testnet4Config('', 'includeconf=other.conf\n'))
  await writeFile(
    join(dir, 'other.conf'),
    'blockfilterindex=1\npeerblockfilters=1\ndisablewallet=1\n',
  )

  const prefill = await conf.read().once()
  assert.equal(prefill.blockfilters.blockfilterindex, null)
  assert.equal(prefill.wallet.enable, null)
  await conf.merge(
    {},
    {
      blockfilters: prefill.blockfilters,
      wallet: prefill.wallet,
      dbcache: 512,
    },
  )

  const text = await readFile(path, 'utf8')
  assert.match(text, /^includeconf=other\.conf$/m)
  assert.doesNotMatch(text, /^(?:disablewallet|blockfilterindex)=/m)
})

test('blank text entries do not invalidate nonempty peer entries', () => {
  for (const key of ['addnode', 'connect']) {
    const input = `blocknotify=\n${key}=\n${key}=192.0.2.1:8333\n`
    const parsed = bitcoinConfFile.validate(
      bitcoinConfFile.readData(testnet4Config(input)),
    )
    assert.deepEqual(parsed.connectpeer.value.peers, ['192.0.2.1:8333'])
    const output = bitcoinConfFile.writeData(parsed)
    assert.ok(output.includes(`${key}=192.0.2.1:8333\n`))
    assert.doesNotMatch(output, /^(?:blocknotify|addnode|connect)=$/m)
  }
})

for (const [before, peerLines, selection] of [
  [
    'connect=0\naddnode=192.0.2.1:8333\n',
    ['addnode=192.0.2.1:8333', 'noconnect=1'],
    'connect',
  ],
  [
    'noconnect=1\naddnode=192.0.2.1:8333\n',
    ['addnode=192.0.2.1:8333', 'noconnect=1'],
    'connect',
  ],
  [
    'connect=192.0.2.2:8333\nnoconnect=1\naddnode=192.0.2.1:8333\n',
    ['addnode=192.0.2.1:8333', 'noconnect=1'],
    'connect',
  ],
  [
    'connect=192.0.2.2:8333\nnoconnect=1\nconnect=192.0.2.3:8333\n',
    ['connect=192.0.2.3:8333'],
    'connect',
  ],
  [
    'noconnect=1\nconnect=192.0.2.3:8333\n',
    ['connect=192.0.2.3:8333'],
    'connect',
  ],
  [
    'connect=192.0.2.2:8333\nnoconnect=0\n',
    ['connect=192.0.2.2:8333', 'noconnect=0'],
    'connect',
  ],
  ['noconnect=0\n', ['noconnect=0'], 'connect'],
  ...['\u00a01', '\v', '\f'].map((value) => [
    `connect=192.0.2.2:8333\nnoconnect=${value}\n`,
    ['connect=192.0.2.2:8333', 'noconnect=0'],
    'connect',
  ]),
  [
    'connect=192.0.2.2:8333\naddnode=192.0.2.1:8333\n',
    ['addnode=192.0.2.1:8333', 'connect=192.0.2.2:8333'],
    'connect',
  ],
  ['connect=\nconnect=192.0.2.1:8333\n', ['connect=192.0.2.1:8333'], 'connect'],
  ['addnode=\naddnode=192.0.2.1:8333\n', ['addnode=192.0.2.1:8333'], 'addnode'],
  ['addnode=\n', [], 'addnode'],
]) {
  test(`merges peer config ${JSON.stringify(before)}`, async (t) => {
    const dir = await mkdtemp(join(tmpdir(), 'bitcoin-conf-'))
    t.after(() => rm(dir, { recursive: true, force: true }))
    const path = join(dir, 'bitcoin.conf')
    const conf = bitcoinConfFile.withPath(path)
    await writeFile(path, testnet4Config(`${before}blocknotify=\n`))

    assert.equal((await conf.read().once()).connectpeer.selection, selection)
    await conf.merge({}, { maxmempool: 256 })

    const text = await readFile(path, 'utf8')
    assert.deepEqual(
      (text.match(/^(?:connect|noconnect|addnode)=.*$/gm) ?? []).sort(),
      peerLines,
    )
    assert.doesNotMatch(text, /^blocknotify=/m)
    const merged = await conf.read().once()
    assert.equal(merged.connectpeer.selection, selection)
    assert.equal(merged.maxmempool, 256)
  })
}

test('switching from Add Node to Connect drops the old Add Node list', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'bitcoin-conf-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const path = join(dir, 'bitcoin.conf')
  const conf = bitcoinConfFile.withPath(path)
  await writeFile(path, testnet4Config('addnode=192.0.2.1:8333\n'))

  await conf.merge(
    {},
    {
      connectpeer: {
        selection: 'connect',
        value: { peers: ['192.0.2.2:8333'] },
      },
    },
  )
  const text = await readFile(path, 'utf8')
  assert.deepEqual(text.match(/^(?:connect|noconnect|addnode)=.*$/gm) ?? [], [
    'connect=192.0.2.2:8333',
  ])
})

for (const suffix of ['', 'noconnect=0\n']) {
  test(`clearing Connect peers writes the rollback-safe flag (${JSON.stringify(suffix)})`, async (t) => {
    const dir = await mkdtemp(join(tmpdir(), 'bitcoin-conf-'))
    t.after(() => rm(dir, { recursive: true, force: true }))
    const path = join(dir, 'bitcoin.conf')
    const conf = bitcoinConfFile.withPath(path)
    await writeFile(path, testnet4Config(`connect=192.0.2.1:8333\n${suffix}`))

    await conf.merge(
      {},
      {
        connectpeer: { selection: 'connect', value: { peers: [] } },
      },
    )
    const text = await readFile(path, 'utf8')
    assert.deepEqual(text.match(/^(?:no)?connect=.*$/gm), ['noconnect=1'])
  })
}

test('Testnet4 settings take precedence and preserve other sections', () => {
  const parsed = bitcoinConfFile.validate(
    bitcoinConfFile.readData(
      testnet4Config(
        'blocksonly=0\nconnect=192.0.2.1:48333\n[regtest]\nconnect=192.0.2.2:18444\n',
        'noblocksonly=1\nnoconnect=0\nincludeconf=custom.conf\n',
      ),
    ),
  )

  assert.equal(parsed.blocksonly, false)
  assert.deepEqual(parsed.connectpeer.value.peers, ['192.0.2.1:48333'])
  const output = bitcoinConfFile.writeData(parsed)
  assert.match(output, /^chain=testnet4$/m)
  assert.match(output, /^includeconf=custom\.conf$/m)
  assert.match(output, /\[regtest\]\nconnect=192\.0\.2\.2:18444\n/)
  assert.doesNotMatch(output, /^(?:noconnect|noblocksonly)=/m)
})

test('legacy flat peer settings are written only in the Testnet4 section', () => {
  const parsed = bitcoinConfFile.validate(
    bitcoinConfFile.readData('connect=192.0.2.1:48333\nnoconnect=1\n'),
  )

  assert.equal(parsed.connectpeer.selection, 'connect')
  assert.deepEqual(parsed.connectpeer.value.peers, [])
  const output = bitcoinConfFile.writeData(parsed)
  const [defaults, network] = output.split('[testnet4]\n')
  assert.doesNotMatch(defaults, /^(?:no)?connect=/m)
  assert.match(network, /^noconnect=1$/m)
})

test('I2PControl sees literal quotes written around a password containing =', () => {
  const config = i2pdConfFile.validate({
    i2pcontrol: { password: 'test=value' },
  })
  const text = i2pdConfFile.writeData(config)
  assert.equal(readI2pControlPassword(text), '"test=value"')
})

test('I2PControl reads a hand-written password up to the comment', () => {
  const text =
    '[http]\npassword=not-this\n[i2pcontrol] # health probe\npassword = value=1  # comment\n'
  assert.equal(readI2pControlPassword(text), 'value=1')
  assert.equal(readI2pControlPassword('i2pcontrol.password=\n'), '')
})
