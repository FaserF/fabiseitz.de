# Google Calendar CORS Issue - Documentation

## Problem

Google Calendar iCal feeds do **not** send CORS headers, which means browsers block direct JavaScript `fetch` requests to Google Calendar.

### Error Message

```text
Access to fetch at 'https://calendar.google.com/calendar/ical/...' from origin 'https://fabiseitz.de'
has been blocked by CORS policy: No 'Access-Control-Allow-Origin' header is present on the requested resource.
```

## Why does this happen?

1. **CORS (Cross-Origin Resource Sharing)** is a browser security mechanism.
2. Google Calendar does not return `Access-Control-Allow-Origin` headers.
3. Browsers automatically block cross-origin requests that lack CORS headers.
4. This is a **security feature**, not a bug.

## Current Solution

### Implemented: CORS Proxy

- **Proxy service:** `api.allorigins.win`
- **How it works:** The proxy fetches the iCal feed and adds CORS headers.
- **Status:** Works, but is not ideal for production use.

### Code Implementation

```javascript
// vhs-calendar.js uses a CORS proxy directly
const CORS_PROXY = 'https://api.allorigins.win/raw?url=';
const proxiedUrl = CORS_PROXY + encodeURIComponent(CALENDAR_ICAL_URL);
```

## Issues with Public CORS Proxies

1. **Reliability:** Public proxies can go offline or be blocked.
2. **Performance:** Extra latency introduced by the proxy hop.
3. **Security:** Third parties can inspect requests passing through the proxy.
4. **Rate limits:** Public proxies frequently enforce strict rate limits.

## Recommended Solutions for Production

### Option 1: Cloudflare Worker (Recommended) ⭐

**Advantages:**

- Fast and reliable
- Free for moderate traffic
- Runs on Cloudflare's edge network
- Full control over CORS headers

**Implementation:**

```javascript
// Cloudflare Worker code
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
```

**Frontend usage:**

```javascript
// Update in vhs-calendar.js:
const CALENDAR_PROXY_URL = 'https://your-worker.your-subdomain.workers.dev/calendar';
```

### Option 2: Self-Hosted Backend Service

**Advantages:**

- Full control
- Can add caching, filtering, and additional features

**Example (Node.js/Express):**

```javascript
app.get('/api/calendar', async (req, res) => {
  const calendarUrl = 'https://calendar.google.com/calendar/ical/.../public/basic.ics'
  const response = await fetch(calendarUrl)
  const icalText = await response.text()

  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Content-Type', 'text/calendar')
  res.send(icalText)
})
```

### Option 3: Google Calendar API (More Complex)

**Advantages:**

- Official API
- More control over calendar data

**Disadvantages:**

- Requires OAuth authentication
- More complex setup
- Subject to API quotas

## Current Status

✅ **Working:** CORS proxy is currently in use.
⚠️ **Needs improvement:** Use a dedicated proxy for production.

## Next Steps

1. **Short-term:** Keep the current solution while it works.
2. **Medium-term:** Deploy a dedicated Cloudflare Worker.
3. **Long-term:** Move to a dedicated backend service if advanced features are needed.

## Fallback Behavior

If the calendar cannot be loaded:

- A user-friendly error message is shown.
- The booking form continues to work.
- Users can still reach out directly.

## Further Information

- [MDN: CORS](https://developer.mozilla.org/en-US/docs/Web/HTTP/CORS)
