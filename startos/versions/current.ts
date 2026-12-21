import { clearOnionTarget } from 'tor-startos/startos/utils/target'
import { onionBinding } from '../init/onionTarget'
import { sdk } from '../sdk'
import { VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '31.3:2',
  releaseNotes: {
    en_US:
      'Once synced, Bitcoin uses less memory, especially after running for a long time.',
    es_ES:
      'Una vez sincronizado, Bitcoin usa menos memoria, sobre todo tras mucho tiempo en funcionamiento.',
    de_DE:
      'Nach der Synchronisierung benötigt Bitcoin weniger Arbeitsspeicher, besonders nach längerer Laufzeit.',
    pl_PL:
      'Po zsynchronizowaniu Bitcoin zużywa mniej pamięci, zwłaszcza po długim czasie działania.',
    fr_FR:
      'Une fois synchronisé, Bitcoin utilise moins de mémoire, surtout après une longue période de fonctionnement.',
  },
  migrations: {
    up: async () => {},
    // The version rolled back to sets its own target if it has the relay.
    down: async ({ effects }) => clearOnionTarget(sdk, effects, onionBinding),
  },
})
