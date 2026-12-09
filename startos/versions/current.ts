import { clearOnionTarget } from 'tor-startos/startos/utils/target'
import { onionBinding } from '../init/onionTarget'
import { sdk } from '../sdk'
import { VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '32.1:3',
  releaseNotes: {
    en_US: `- Requires StartOS 0.4.3 or later.
- The Enable IPC action is available again for integrations such as Stratum V2. Changing it restarts Bitcoin when it is running.
- Updates the embedded router to i2pd 3.0. An empty Connect list in Peer Settings turns off automatic outbound connections.
- Bitcoin advertises a clearnet address to other nodes only when one is published on the Peer interface.
- Bitcoin announces only its onion address to peers routed through the dedicated onion listener. This requires Tor 0.4.9.17:4 or later. If Tor falls back to the ordinary Peer listener, Bitcoin can announce its public IP address to those peers.
- Existing Peer onion hostnames are kept. Tor can move an onion address on a different port to 48333. Check the **Peer** interface and update any saved or shared addresses that changed.
- If you are updating from before 32.1:0 and set blockmaxweight below blockreservedweight, raise or remove blockmaxweight before updating so Bitcoin can start.`,
    es_ES: `- Requiere StartOS 0.4.3 o posterior.
- La acción Habilitar IPC vuelve a estar disponible para integraciones como Stratum V2. Al cambiarla, Bitcoin se reinicia si está en ejecución.
- Actualiza el enrutador integrado a i2pd 3.0. Una lista Conectar vacía en los ajustes de pares desactiva las conexiones salientes automáticas.
- Bitcoin anuncia una dirección clearnet a otros nodos solo cuando hay una publicada en la interfaz Peer.
- Bitcoin solo anuncia su dirección onion a los pares que llegan a través del puerto de escucha dedicado a onion. Esto requiere Tor 0.4.9.17:4 o posterior. Si Tor vuelve a usar el puerto de escucha habitual de la interfaz de pares, Bitcoin puede anunciar su IP pública a esos pares.
- Se conservan los nombres de host onion de la interfaz de pares. Tor puede cambiar al 48333 el puerto de una dirección onion que usaba otro. Revisa la interfaz de pares y actualiza las direcciones guardadas o compartidas que hayan cambiado.
- Si actualizas desde una versión anterior a 32.1:0 y configuraste blockmaxweight por debajo de blockreservedweight, aumenta o elimina blockmaxweight antes de actualizar para que Bitcoin pueda arrancar.`,
    de_DE: `- Erfordert StartOS 0.4.3 oder neuer.
- Die Aktion IPC aktivieren steht für Integrationen wie Stratum V2 wieder zur Verfügung. Beim Ändern startet ein laufendes Bitcoin neu.
- Aktualisiert den integrierten Router auf i2pd 3.0. Eine leere Verbindungsliste in den Peer-Einstellungen deaktiviert automatische ausgehende Verbindungen.
- Bitcoin gibt anderen Knoten nur dann eine Clearnet-Adresse bekannt, wenn auf der Peer-Schnittstelle eine veröffentlicht ist.
- Bitcoin gibt Peers, die über den eigenen Onion-Listener hereinkommen, nur seine Onion-Adresse bekannt. Dafür ist Tor 0.4.9.17:4 oder neuer erforderlich. Wenn Tor auf den normalen Peer-Listener zurückfällt, kann Bitcoin diesen Peers seine öffentliche IP-Adresse mitteilen.
- Bestehende Onion-Hostnamen der Peer-Schnittstelle bleiben erhalten. Tor kann eine Onion-Adresse mit einem anderen Port auf 48333 umstellen. Prüfen Sie die Peer-Schnittstelle und aktualisieren Sie geänderte Adressen, die Sie gespeichert oder weitergegeben haben.
- Wenn Sie von einer Version vor 32.1:0 aktualisieren und blockmaxweight unter blockreservedweight eingestellt haben, erhöhen oder entfernen Sie blockmaxweight vor dem Update, damit Bitcoin starten kann.`,
    pl_PL: `- Wymaga StartOS 0.4.3 lub nowszego.
- Opcja Włącz IPC jest ponownie dostępna dla integracji takich jak Stratum V2. Zmiana ustawienia uruchamia ponownie działającą usługę Bitcoin.
- Aktualizuje wbudowany router do i2pd 3.0. Pusta lista Połącz w ustawieniach węzłów wyłącza automatyczne połączenia wychodzące.
- Bitcoin ogłasza innym węzłom adres clearnet tylko wtedy, gdy jest on opublikowany w interfejsie Peer.
- Bitcoin ogłasza tylko swój adres onion węzłom obsługiwanym przez dedykowany port onion. Wymaga to Tora w wersji 0.4.9.17:4 lub nowszej. Jeśli Tor przekieruje ruch na zwykły port połączeń z węzłami, Bitcoin może ogłosić tym węzłom swój publiczny adres IP.
- Dotychczasowe nazwy hostów onion interfejsu połączeń z węzłami zostają zachowane. Tor może zmienić inny port adresu onion na 48333. Sprawdź ten interfejs i zaktualizuj zapisane lub udostępnione adresy, które się zmieniły.
- Jeśli aktualizujesz z wersji wcześniejszej niż 32.1:0 i masz ustawione blockmaxweight poniżej blockreservedweight, zwiększ lub usuń blockmaxweight przed aktualizacją, aby Bitcoin mógł się uruchomić.`,
    fr_FR: `- Nécessite StartOS 0.4.3 ou ultérieur.
- L’action Activer IPC est de nouveau disponible pour les intégrations comme Stratum V2. Modifier ce réglage redémarre Bitcoin si le service est en cours d’exécution.
- Le routeur intégré passe à i2pd 3.0. Une liste Connecter vide dans les paramètres des pairs désactive les connexions sortantes automatiques.
- Bitcoin n'annonce une adresse clearnet aux autres nœuds que lorsqu'une adresse est publiée sur l'interface Peer.
- Bitcoin annonce uniquement son adresse onion aux pairs qui passent par le port d’écoute dédié à onion. Cela nécessite Tor 0.4.9.17:4 ou une version ultérieure. Si Tor se replie sur le port d’écoute habituel de l’interface des pairs, Bitcoin peut annoncer son adresse IP publique à ces pairs.
- Les noms d’hôte onion de l’interface des pairs sont conservés. Tor peut faire passer au port 48333 une adresse onion qui utilisait un autre port. Vérifiez l’interface des pairs et mettez à jour les adresses enregistrées ou partagées qui ont changé.
- Si vous mettez à jour depuis une version antérieure à 32.1:0 et avez réglé blockmaxweight en dessous de blockreservedweight, augmentez ou supprimez blockmaxweight avant la mise à jour pour que Bitcoin puisse démarrer.`,
  },
  migrations: {
    up: async () => {},
    // The version rolled back to sets its own target if it has the relay.
    down: async ({ effects }) => clearOnionTarget(sdk, effects, onionBinding),
  },
})
