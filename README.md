# Kamer-app

App voor een Galaxy Tab A9+ aan de muur: darts, muziek via Spotify, wekker, timers, agenda en weer.

## Installeren

### 1. Online zetten
Zet deze map in een GitHub-repository en ga naar Settings > Pages. Kies bij Branch `main` en `/ (root)`. Na een paar minuten staat de app op (let op de hoofdletter K) `https://siemvanhoof.github.io/Kamer-app/`.

### 2. Tablet op slot met Fully Kiosk Browser
1. Installeer Fully Kiosk Browser op de tablet en vul als Start URL het adres van de app in.
2. Zet aan: Keep Screen On, Autoplay (voor de wekker), Launch on Boot, Enable JavaScript Interface (Advanced Web Settings, voor het starten van Spotify) en File Upload (voor foto's).
3. Zet Remote Administration aan en kies een wachtwoord.
4. Zet als laatste Kiosk Mode aan. Kies eerst een pincode en onthoud het uitgangsgebaar.

De JavaScript Interface geeft de geladen website veel rechten. Zet daarom bij URL Whitelist alleen het adres van de app en `https://accounts.spotify.com/*`.

### 3. Spotify
Maak op developer.spotify.com/dashboard een app met als Redirect URI precies het adres van de app, met de schuine streep aan het eind. Zet de Client ID in de app bij Instellingen > Spotify, of via `beheer.html`.

## Beheren vanaf de MacBook
Open `beheer.html` op het adres van de app.

## Voor ontwikkelaars
Gewone HTML, CSS en JavaScript, zonder bouwstap. Tests: `npm test`. Verhoog bij een nieuwe versie het nummer in `versie.json`; de tablet ververst zichzelf dan in de ruststand.

Spellen staan in `js/spellen.js` als lijst gebeurtenissen die wordt afgespeeld. Statistieken worden daar steeds opnieuw uit berekend.

Lettertype Barlow: SIL Open Font License, zie `fonts/`.
