import { clearOnionTarget } from 'tor-startos/startos/utils/target'
import { onionBinding } from '../init/onionTarget'
import { sdk } from '../sdk'
import { VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '31.3:0',
  releaseNotes: {
    en_US: `- Requires StartOS 0.4.3 or later.
- Updates Bitcoin Core to 31.3 and the embedded I2P router to i2pd 3.0.
- The Enable IPC action is available again for integrations such as Stratum V2. Changing it restarts Bitcoin when it is running.
- Bitcoin advertises a clearnet address to other nodes only when one is published on the Peer interface.
- Bitcoin announces only its onion address to peers routed through the dedicated onion listener. This requires Tor 0.4.9.17:4 or later. If Tor falls back to the ordinary Peer listener, Bitcoin can announce its public IP address to those peers.
- Existing Peer onion hostnames are kept. Tor can move an onion address on a different port to 48333. Check the **Peer** interface and update any saved or shared addresses that changed.
- Bitcoin Core stops creating its own onion service. If you used it, add a Tor address to the **Peer** interface and update your clients to use the new address.
- If you are updating from before 31.2:2, the ZeroMQ Block and ZeroMQ Transaction interfaces are removed. Other services on this StartOS server can still subscribe to ZeroMQ notifications.`,
    es_ES: `- Requiere StartOS 0.4.3 o posterior.
- Actualiza Bitcoin Core a 31.3 y el enrutador I2P integrado a i2pd 3.0.
- La acción Habilitar IPC vuelve a estar disponible para integraciones como Stratum V2. Al cambiarla, Bitcoin se reinicia si está en ejecución.
- Bitcoin anuncia una dirección clearnet a otros nodos solo cuando hay una publicada en la interfaz Peer.
- Bitcoin solo anuncia su dirección onion a los pares que llegan a través del puerto de escucha dedicado a onion. Esto requiere Tor 0.4.9.17:4 o posterior. Si Tor vuelve a usar el puerto de escucha habitual de la interfaz de pares, Bitcoin puede anunciar su IP pública a esos pares.
- Se conservan los nombres de host onion de la interfaz de pares. Tor puede cambiar al 48333 el puerto de una dirección onion que usaba otro. Revisa la interfaz de pares y actualiza las direcciones guardadas o compartidas que hayan cambiado.
- Bitcoin Core deja de crear su propio servicio onion. Si lo usabas, añade una dirección Tor a la interfaz de pares y configura tus clientes para que usen la nueva dirección.
- Si actualizas desde una versión anterior a 31.2:2, se eliminan las interfaces Bloque ZeroMQ y Transacción ZeroMQ. Los demás servicios de este servidor StartOS pueden seguir suscribiéndose a las notificaciones ZeroMQ.`,
    de_DE: `- Erfordert StartOS 0.4.3 oder neuer.
- Aktualisiert Bitcoin Core auf 31.3 und den integrierten I2P-Router auf i2pd 3.0.
- Die Aktion IPC aktivieren steht für Integrationen wie Stratum V2 wieder zur Verfügung. Beim Ändern startet ein laufendes Bitcoin neu.
- Bitcoin gibt anderen Knoten nur dann eine Clearnet-Adresse bekannt, wenn auf der Peer-Schnittstelle eine veröffentlicht ist.
- Bitcoin gibt Peers, die über den eigenen Onion-Listener hereinkommen, nur seine Onion-Adresse bekannt. Dafür ist Tor 0.4.9.17:4 oder neuer erforderlich. Wenn Tor auf den normalen Peer-Listener zurückfällt, kann Bitcoin diesen Peers seine öffentliche IP-Adresse mitteilen.
- Bestehende Onion-Hostnamen der Peer-Schnittstelle bleiben erhalten. Tor kann eine Onion-Adresse mit einem anderen Port auf 48333 umstellen. Prüfen Sie die Peer-Schnittstelle und aktualisieren Sie geänderte Adressen, die Sie gespeichert oder weitergegeben haben.
- Bitcoin Core erstellt keinen eigenen Onion-Dienst mehr. Wenn Sie ihn verwendet haben, fügen Sie der Peer-Schnittstelle eine Tor-Adresse hinzu und stellen Sie Ihre Clients auf die neue Adresse um.
- Beim Update von einer Version vor 31.2:2 entfallen die Schnittstellen ZeroMQ-Block und ZeroMQ-Transaktion. Andere Dienste auf diesem StartOS-Server können ZeroMQ-Benachrichtigungen weiterhin abonnieren.`,
    pl_PL: `- Wymaga StartOS 0.4.3 lub nowszego.
- Aktualizuje Bitcoin Core do wersji 31.3 i wbudowany router I2P do i2pd 3.0.
- Opcja Włącz IPC jest ponownie dostępna dla integracji takich jak Stratum V2. Zmiana ustawienia uruchamia ponownie działającą usługę Bitcoin.
- Bitcoin ogłasza innym węzłom adres clearnet tylko wtedy, gdy jest on opublikowany w interfejsie Peer.
- Bitcoin ogłasza tylko swój adres onion węzłom obsługiwanym przez dedykowany port onion. Wymaga to Tora w wersji 0.4.9.17:4 lub nowszej. Jeśli Tor przekieruje ruch na zwykły port połączeń z węzłami, Bitcoin może ogłosić tym węzłom swój publiczny adres IP.
- Dotychczasowe nazwy hostów onion interfejsu połączeń z węzłami zostają zachowane. Tor może zmienić inny port adresu onion na 48333. Sprawdź ten interfejs i zaktualizuj zapisane lub udostępnione adresy, które się zmieniły.
- Bitcoin Core przestaje tworzyć własną usługę onion. Jeśli z niej korzystasz, dodaj adres Tor do interfejsu połączeń z węzłami i ustaw nowy adres w klientach.
- Przy aktualizacji z wersji wcześniejszej niż 31.2:2 interfejsy Blok ZeroMQ i Transakcja ZeroMQ zostaną usunięte. Inne usługi na tym serwerze StartOS nadal mogą subskrybować powiadomienia ZeroMQ.`,
    fr_FR: `- Nécessite StartOS 0.4.3 ou ultérieur.
- Met à jour Bitcoin Core vers la version 31.3 et le routeur I2P intégré vers i2pd 3.0.
- L’action Activer IPC est de nouveau disponible pour les intégrations comme Stratum V2. Modifier ce réglage redémarre Bitcoin si le service est en cours d’exécution.
- Bitcoin n'annonce une adresse clearnet aux autres nœuds que lorsqu'une adresse est publiée sur l'interface Peer.
- Bitcoin annonce uniquement son adresse onion aux pairs qui passent par le port d’écoute dédié à onion. Cela nécessite Tor 0.4.9.17:4 ou une version ultérieure. Si Tor se replie sur le port d’écoute habituel de l’interface des pairs, Bitcoin peut annoncer son adresse IP publique à ces pairs.
- Les noms d’hôte onion de l’interface des pairs sont conservés. Tor peut faire passer au port 48333 une adresse onion qui utilisait un autre port. Vérifiez l’interface des pairs et mettez à jour les adresses enregistrées ou partagées qui ont changé.
- Bitcoin Core cesse de créer son propre service onion. Si vous l’utilisiez, ajoutez une adresse Tor à l’interface des pairs et configurez vos clients pour utiliser la nouvelle adresse.
- Si vous mettez à jour depuis une version antérieure à 31.2:2, les interfaces Bloc ZeroMQ et Transaction ZeroMQ sont supprimées. Les autres services sur ce serveur StartOS peuvent toujours s’abonner aux notifications ZeroMQ.`,
  },
  migrations: {
    up: async () => {},
    // The version rolled back to sets its own target if it has the relay.
    down: async ({ effects }) => clearOnionTarget(sdk, effects, onionBinding),
  },
})
