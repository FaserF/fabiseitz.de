/**
 * VHS Calendar Integration
 * Fetches Google Calendar events and filters for VHS availability
 */

(function () {
    // VHS availability times (in 24h format)
    const VHS_AVAILABILITY = {
        weekdays: { start: '18:30', end: '21:00' }, // Mon-Thu
        friday: { start: '16:30', end: '19:30' },
        weekend: { start: '10:00', end: '18:00' } // Sat-Sun
    };

    // Fixed blocked dates (month-day format, always blocked every year)
    const BLOCKED_DATES = [
        { month: 12, day: 24 }, // Christmas Eve
        { month: 12, day: 25 }, // Christmas Day
        { month: 12, day: 26 }, // 2nd Christmas Day
        { month: 12, day: 31 }, // New Year's Eve
        { month: 1, day: 1 },   // New Year's Day
        { month: 11, day: 26 }  // November 26
    ];

    const CALENDAR_ICAL_URL = 'https://calendar.google.com/calendar/ical/20f927fc2cd88c728aa298e86fd00973456fd5f875e0eed0cc4e98eb6260dbad%40group.calendar.google.com/public/basic.ics';

    let calendarEvents = [];
    let availableSlots = [];

    const init = () => {
        // Only initialize if calendar URL is configured
        if (!CALENDAR_ICAL_URL) {
            console.warn('VHS Calendar: No calendar URL configured');
            showFallbackMessage();
            return;
        }

        // Skip calendar loading if running from file:// protocol (CORS restrictions)
        if (window.location.protocol === 'file:') {
            console.warn('VHS Calendar: Cannot load calendar from file:// protocol due to CORS restrictions.');
            showFallbackMessage();
            return;
        }

        // Wait for i18n to be ready before rendering
        if (window.i18n && window.i18n.translations && Object.keys(window.i18n.translations).length > 0) {
            loadCalendarEvents();
            setupFormFilters();
        } else {
            // Listener for subsequent init
            window.addEventListener('i18nInitialized', () => {
                loadCalendarEvents();
                setupFormFilters();
            });

            // Also wait for DOMContentLoaded slightly longer? No, i18nInitialized should fire.
            // If i18n fails, we might hang? i18n.js has error handling but might not fire success.
            // Fallback init after 2 seconds if i18n doesn't show up?
            setTimeout(() => {
                if (!calendarEvents.length && !window.vhsCalendarFallbackMode) {
                    console.warn('VHS Calendar: i18n timed out, forcing load');
                    loadCalendarEvents();
                    setupFormFilters();
                }
            }, 2000);
        }

        // Re-render when language changes
        window.addEventListener('languageChanged', () => {
            renderCalendarWidget();
            showFallbackMessageIfNeeded();
        });
    };

    // Helper to re-show fallback message if we are in fallback mode
    const showFallbackMessageIfNeeded = () => {
        if (window.vhsCalendarFallbackMode) {
            showFallbackMessage();
        }
    };

    /**
     * Show fallback mode - display calendar with warning when data can't be loaded
     */
    const showFallbackMessage = () => {
        const getTranslation = (key, fallback) => {
            return window.i18n?.t(key) || fallback;
        };

        // Set fallback mode flag
        window.vhsCalendarFallbackMode = true;

        // Update description text with warning
        const descriptionEl = document.querySelector('.vhs__calendar-description');
        if (descriptionEl) {
            descriptionEl.innerHTML = `
                <div class="vhs-calendar-warning" style="background: rgba(245, 158, 11, 0.1); border: 1px solid rgba(245, 158, 11, 0.5); border-radius: var(--border-radius-md); padding: var(--space-md); margin-bottom: var(--space-md);">
                    <span style="color: #f59e0b; margin-right: var(--space-xs);">${window.fabIcon ? window.fabIcon("bx-error-circle", "") : ""}</span>
                    <span>${getTranslation('vhs.calendar.fallbackWarning', 'Live-Kalenderdaten nicht verfügbar. Angezeigte Termine sind eventuell nicht aktuell – ich bestätige die Verfügbarkeit nach Ihrer Anfrage.')}</span>
                </div>
            `;
        }

        // Generate slots assuming all dates are available (no events blocking)
        availableSlots = calculateAvailableSlots([]);

        // Render the calendar widget
        renderCalendarWidget();
    };

    /**
     * Load calendar events from Google Calendar iCal feed
     * Uses multiple CORS proxies with fallback strategy
     */
    const loadCalendarEvents = async () => {
        if (
            ['localhost', '127.0.0.1'].includes(window.location.hostname) ||
            window.location.protocol === 'file:'
        ) {
            showFallbackMessage();
            return;
        }
        // Validation: Check if SITE_CONFIG exists
        const configProxy = window.SITE_CONFIG?.endpoints?.calendarProxy;

        // Define proxy candidates in order of preference
        // 1. Own backend/worker (most reliable if set up)
        // 2. corsproxy.io (fast, reliable public proxy)
        // 3. allorigins.win (backup public proxy)
        const proxies = [
            configProxy,
            'https://corsproxy.io/?',
            'https://api.allorigins.win/raw?url='
        ].filter(Boolean); // Remove null/undefined

        console.log(`VHS Calendar: Attempting to load with ${proxies.length} proxy candidates`);

        // Helper to try a single proxy
        const tryFetch = async (proxyBaseUrl) => {
            const proxiedUrl = proxyBaseUrl + encodeURIComponent(CALENDAR_ICAL_URL);
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 8000); // 8 second timeout per proxy

            try {
                const response = await fetch(proxiedUrl, {
                    method: 'GET',
                    mode: 'cors',
                    credentials: 'omit',
                    headers: { 'Accept': 'text/calendar, text/plain, */*' },
                    signal: controller.signal
                });
                clearTimeout(timeoutId);

                if (!response.ok) throw new Error(`Status ${response.status}`);
                const text = await response.text();
                if (!text || !text.includes('BEGIN:VCALENDAR')) throw new Error('Invalid iCal data');

                return text;
            } catch (error) {
                clearTimeout(timeoutId);
                throw error;
            }
        };

        // Show loading state
        const widgetContainer = document.getElementById('vhs-calendar-widget');
        if (widgetContainer) {
            widgetContainer.innerHTML = `
                <div style="text-align: center; padding: 4rem; color: var(--color-text-secondary);">
                    <span style="font-size: 3rem; color: var(--color-primary); margin-bottom: 1rem;">${window.fabIcon ? window.fabIcon("bx-loader-alt", "bx-spin") : ""}</span>
                    <p>${window.i18n?.t('vhs.calendar.loading', 'Lade Kalenderdaten...')}</p>
                    <small style="opacity: 0.7; display: block; margin-top: 0.5rem;" id="vhs-loading-status"></small>
                </div>
            `;
        }

        const updateLoadingStatus = (msg) => {
            const el = document.getElementById('vhs-loading-status');
            if (el) el.textContent = msg;
        };

        // Iterate through proxies
        let icalText = null;
        for (const proxy of proxies) {
            try {
                // Skip if it tries to use same proxy twice (unlikely but possible if config duplicates)
                console.log(`VHS Calendar: Trying proxy ${proxy}...`);
                // updateLoadingStatus(`Verbinde via ${new URL(proxy).hostname}...`); // Optional details

                icalText = await tryFetch(proxy);
                console.log(`VHS Calendar: Success with ${proxy}`);
                break; // Success!
            } catch (err) {
                console.warn(`VHS Calendar: Failed with ${proxy}`, err);
                // Continue to next proxy
            }
        }

        if (icalText) {
            try {
                calendarEvents = parseICal(icalText);
                availableSlots = calculateAvailableSlots(calendarEvents);
                renderCalendarWidget();
                updateFormFields();
            } catch (parseErr) {
                console.error('VHS Calendar: Parsing error', parseErr);
                showFallbackMessage();
            }
        } else {
            console.error('VHS Calendar: All proxies failed.');
            showFallbackMessage();
        }
    };

    /**
     * Parse iCal format text into event objects
     */
    const parseICal = (icalText) => {
        const events = [];
        const lines = icalText.split('\n');
        let currentEvent = null;

        for (let i = 0; i < lines.length; i++) {
            const line = lines[i].trim();

            if (line === 'BEGIN:VEVENT') {
                currentEvent = {};
            } else if (line === 'END:VEVENT' && currentEvent) {
                // If DTSTART exists but DTEND missing, infer end
                if (currentEvent.start && !currentEvent.end) {
                    // Check if it was a full-day event (start is midnight)
                    const isMidnight = currentEvent.start.getHours() === 0 && currentEvent.start.getMinutes() === 0;

                    const endDate = new Date(currentEvent.start);
                    if (isMidnight) {
                        // Assume 1 day duration for full-day events
                        endDate.setDate(endDate.getDate() + 1);
                    } else {
                        // Assume 1 hour for timed events
                        endDate.setHours(endDate.getHours() + 1);
                    }
                    currentEvent.end = endDate;
                }

                if (currentEvent.start && currentEvent.end) {
                    events.push(currentEvent);
                }
                currentEvent = null;
            } else if (currentEvent) {
                // ONLY parse start and end times - ignore all other fields (summary, description, etc.)
                // This ensures no sensitive data (event titles, descriptions) can be displayed
                if (line.startsWith('DTSTART')) {
                    currentEvent.start = parseICalDate(line);
                } else if (line.startsWith('DTEND')) {
                    currentEvent.end = parseICalDate(line);
                }
                // Explicitly ignore SUMMARY, DESCRIPTION, LOCATION, and all other fields
                // We only need start/end times to calculate availability
            }
        }

        console.log('VHS Calendar: Loaded ' + events.length + ' events.');
        return events;
    };

    /**
     * Parse iCal date format (YYYYMMDDTHHmmss or YYYYMMDD)
     * Supports UTC (Z suffix)
     */
    const parseICalDate = (line) => {
        const dateStr = line.split(':')[1] || line.split(';')[0].split(':')[1];
        if (!dateStr) return null;

        // Clean string (remove all \r)
        const cleanDateStr = dateStr.replaceAll('\r', '');

        // Handle timezone and format
        let date;
        if (cleanDateStr.includes('T')) {
            // Has time: YYYYMMDDTHHmmss[Z]
            // Check for UTC 'Z'
            const isUTC = cleanDateStr.endsWith('Z');
            const raw = cleanDateStr.replace('Z', '');

            const datePart = raw.substring(0, 8);
            const timePart = raw.substring(9, 15);

            if (isUTC) {
                date = new Date(Date.UTC(
                    datePart.substring(0, 4),
                    parseInt(datePart.substring(4, 6)) - 1,
                    datePart.substring(6, 8),
                    timePart.substring(0, 2),
                    timePart.substring(2, 4),
                    timePart.substring(4, 6)
                ));
            } else {
                date = new Date(
                    datePart.substring(0, 4),
                    parseInt(datePart.substring(4, 6)) - 1,
                    datePart.substring(6, 8),
                    timePart.substring(0, 2),
                    timePart.substring(2, 4),
                    timePart.substring(4, 6)
                );
            }
        } else {
            // Date only: YYYYMMDD
            date = new Date(
                cleanDateStr.substring(0, 4),
                parseInt(cleanDateStr.substring(4, 6)) - 1,
                cleanDateStr.substring(6, 8)
            );
        }

        return date;
    };

    /**
     * Calculate available slots based on VHS availability and existing events
     */
    const calculateAvailableSlots = (events) => {
        const slots = [];
        const today = new Date();
        const endDate = new Date(today);
        endDate.setDate(endDate.getDate() + 28); // Next 4 weeks

        // Helper to check if a date is blocked
        const isBlockedDate = (date) => {
            const month = date.getMonth() + 1; // getMonth() is 0-indexed
            const day = date.getDate();
            return BLOCKED_DATES.some(blocked => blocked.month === month && blocked.day === day);
        };

        // Generate available slots
        for (let date = new Date(today); date <= endDate; date.setDate(date.getDate() + 1)) {
            // Skip fixed blocked dates (holidays)
            if (isBlockedDate(date)) {
                continue;
            }

            const dayOfWeek = date.getDay();

            let availability;
            if (dayOfWeek >= 1 && dayOfWeek <= 4) {
                // Mon-Thu
                availability = VHS_AVAILABILITY.weekdays;
            } else if (dayOfWeek === 5) {
                // Friday
                availability = VHS_AVAILABILITY.friday;
            } else if (dayOfWeek === 0 || dayOfWeek === 6) {
                // Weekend
                availability = VHS_AVAILABILITY.weekend;
            } else {
                continue; // Skip other days
            }

            // Parse base window start/end
            const [baseStartHour, baseStartMin] = availability.start.split(':').map(Number);
            const [baseEndHour, baseEndMin] = availability.end.split(':').map(Number);

            const windowStart = new Date(date);
            windowStart.setHours(baseStartHour, baseStartMin, 0, 0);

            const windowEnd = new Date(date);
            windowEnd.setHours(baseEndHour, baseEndMin, 0, 0);

            // Generate 45-minute slots within the window
            let currentSlotStart = new Date(windowStart);
            const slotDuration = 45 * 60 * 1000; // 45 minutes in ms

            while (currentSlotStart.getTime() + slotDuration <= windowEnd.getTime()) {
                const currentSlotEnd = new Date(currentSlotStart.getTime() + slotDuration);

                // Check if slot overlaps with ANY busy event
                const isBlocked = events.some(event => {
                    if (!event.start || !event.end) return false;
                    const eventStart = new Date(event.start);
                    const eventEnd = new Date(event.end);

                    // Specific fix for multi-day events:
                    // Check intersection: (SlotStart < EventEnd) && (SlotEnd > EventStart)
                    return (currentSlotStart < eventEnd && currentSlotEnd > eventStart);
                });

                if (!isBlocked) {
                    // Format time string HH:MM
                    const formatTime = (d) => {
                        return d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
                    };

                    slots.push({
                        date: new Date(date),
                        start: formatTime(currentSlotStart),
                        end: formatTime(currentSlotEnd),
                        available: true
                    });
                }

                // Move to next slot
                currentSlotStart = new Date(currentSlotStart.getTime() + slotDuration);
            }
        }

        return slots;
    };

    /**
     * Render calendar widget with visual grid and multi-select
     */
    const __renderer = window.createVhsCalendarRender ? window.createVhsCalendarRender(() => availableSlots) : null;
    const renderCalendarWidget = () => __renderer?.renderCalendarWidget();
    const updateFormFields = () => __renderer?.updateFormFields();
    const updateTimeOptions = (selectedDate, timeSelect) => __renderer?.updateTimeOptions(selectedDate, timeSelect);
    const showCalendarError = (customMessage = null) => __renderer?.showCalendarError(customMessage);
    const setupFormFilters = () => __renderer?.setupFormFilters();

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
