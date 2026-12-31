# Dots and Boxes

- Play the computer (works offline)
- 2 players on one phone (works offline)
- 2 players on two phones over the same Wi-Fi or hotspot (WebSocket).
  One phone hosts, the other enters the host's address. No internet needed.
- 2 players anywhere over the internet. One hosts and sends the 8-letter room code.
  Moves travel through free public Nostr relays (list in mobile/src/netgame.js).
  Messages are signed but not encrypted, so share the code only with your friend.
- Previous games are saved on the phone (last 50). Step through them, or continue an unfinished
  computer or one-phone game.

## Build the Android APK
1. Put these files (including the .github folder) at the top level of a GitHub repo.
2. Open Actions > Build Android APK > Run workflow.
3. Download the APK from Artifacts and install it on BOTH phones.

Expo Go cannot run the Wi-Fi mode; use the APK.
If you use a phone hotspot, host on the phone that is connected to the hotspot.
# dots-and-loops-web3-online
