# Christmas Party Town

A cozy 3D multiplayer Christmas party for the office, playable in any browser.

- Log in with a Gmail address and a party password (first login signs you up)
- Create a character: Santa, Teacher, Doctor, Nurse, Manager, Chef, Engineer or Elf
- Walk around the party hall, sit at tables and chat with whoever is at your table
- Actions and emotes: sit, cheers, shake hands, wave, happy, dance
- Eat and drink the food on the tables (it runs out for everyone), order from Noel the waiter at the bar, ask him to refill tables
- Send and unwrap virtual gifts
- Shared jukebox with public-domain carols synthesized in the browser

Static site (three.js r149, mqtt.js 5). Real-time sync goes through the public EMQX and HiveMQ MQTT brokers.
Deploy with GitHub Pages: Settings → Pages → Deploy from a branch → `main` / root.
