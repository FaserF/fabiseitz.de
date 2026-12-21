# Google Calendar CORS Issue - Documentation

## Problem

Google Calendar iCal-Feeds unterstÃ¼tzen **keine CORS-Header**, was bedeutet, dass Browser direkte JavaScript-Fetch-Requests zu Google Calendar blockieren.

### Fehlermeldung

```text
Access to fetch at 'https://calendar.google.com/calendar/ical/...' from origin 'https://fabiseitz.de'
has been blocked by CORS policy: No 'Access-Control-Allow-Origin' header is present on the requested resource.
```text

## Warum passiert das?

1. **CORS (Cross-Origin Resource Sharing)** ist eine SicherheitsmaÃŸnahme
2. Google Calendar sendet keine `Access-Control-Allow-Origin` Header
3. Browser blockieren automatisch Cross-Origin-Requests ohne CORS-Header
4. Dies ist eine **SicherheitsmaÃŸnahme**, keine Fehlfunktion

## Aktuelle LÃ¶sung

### Implementiert: CORS-Proxy

- **Proxy-Service:** `api.allorigins.win`
- **Funktionsweise:** Proxy holt den iCal-Feed und fÃ¼gt CORS-Header hinzu
- **Status:** Funktioniert, aber nicht ideal fÃ¼r Produktion

### Code-Implementierung

```javascript
// vhs-calendar.js verwendet sofort einen CORS-Proxy
const CORS_PROXY = 'https://api.allorigins.win/raw?url=';
const proxiedUrl = CORS_PROXY + encodeURIComponent(CALENDAR_ICAL_URL);
```text

## Probleme mit Ã¶ffentlichen CORS-Proxies

1. **ZuverlÃ¤ssigkeit:** Ã–ffentliche Proxies kÃ¶nnen ausfallen oder blockiert werden
2. **Performance:** ZusÃ¤tzliche Latenz durch Proxy
3. **Sicherheit:** Dritte haben Zugriff auf den Request
4. **Rate Limits:** Ã–ffentliche Proxies haben oft Rate Limits

## Empfohlene LÃ¶sungen fÃ¼r Produktion

### Option 1: Cloudflare Worker (Empfohlen) â­

**Vorteile:**

- Schnell und zuverlÃ¤ssig
- Kostenlos fÃ¼r moderate Nutzung
- LÃ¤uft auf Cloudflare's Edge-Netzwerk
- Volle Kontrolle Ã¼ber CORS-Header

**Implementierung:**

```javascript
// Cloudflare Worker Code
addEventListener('fetch', event => {
  event.respondWith(handleRequest(event.request))
})

async function handleRequest(request) {
  const calendarUrl = 'https://calendar.google.com/calendar/ical/.../public/basic.ics'
  const response = await fetch(calendarUrl)
  const icalText = await response.text()

  return new Response(icalText, {
    headers: {
      'Content-Type': 'text/calendar',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET',
    }
  })
}
```text

**Verwendung im Frontend:**

```javascript
// In vhs-calendar.js Ã¤ndern:
const CALENDAR_PROXY_URL = 'https://your-worker.your-subdomain.workers.dev/calendar';
```text

### Option 2: Eigener Backend-Server

**Vorteile:**

- Volle Kontrolle
- Kann zusÃ¤tzliche Features hinzufÃ¼gen (Caching, Filterung, etc.)

**Beispiel (Node.js/Express):**

```javascript
app.get('/api/calendar', async (req, res) => {
  const calendarUrl = 'https://calendar.google.com/calendar/ical/.../public/basic.ics'
  const response = await fetch(calendarUrl)
  const icalText = await response.text()

  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Content-Type', 'text/calendar')
  res.send(icalText)
})
```text

### Option 3: Google Calendar API (Komplexer)

**Vorteile:**

- Offizielle API
- Mehr Kontrolle Ã¼ber Daten

**Nachteile:**

- Erfordert OAuth-Authentifizierung
- Komplexere Implementierung
- API-Quoten

## Aktueller Status

âœ… **Funktioniert:** CORS-Proxy wird verwendet
âš ï¸ **VerbesserungswÃ¼rdig:** FÃ¼r Produktion sollte ein eigener Proxy verwendet werden

## NÃ¤chste Schritte

1. **Kurzfristig:** Aktuelle LÃ¶sung beibehalten (funktioniert)
2. **Mittelfristig:** Cloudflare Worker implementieren
3. **Langfristig:** Eigener Backend-Service fÃ¼r erweiterte Features

## Fallback-Verhalten

Wenn der Kalender nicht geladen werden kann:

- Benutzerfreundliche Fehlermeldung wird angezeigt
- Buchungsformular funktioniert weiterhin
- Benutzer kÃ¶nnen direkt Kontakt aufnehmen

## Weitere Informationen

- [MDN: CORS](https://developer.mozilla.org/en-US/docs/Web/HTTP/CORS)
- [Cloudflare Workers](https://workers.cloudflare.com/)
- [Google Calendar API](https://developers.google.com/calendar/api)
