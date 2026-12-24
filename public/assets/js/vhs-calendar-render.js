/**
 * VHS Calendar Renderer & Form Filter Helpers (split from vhs-calendar.js)
 */
window.createVhsCalendarRender = function createVhsCalendarRender(getSlots) {
    let currentWeeks = 2; // Default 2 weeks
    let currentFilter = { dayType: 'all', time: 'all' }; // Filter state

    const renderCalendarWidget = () => {
        const widgetContainer = document.getElementById('vhs-calendar-widget');
        if (!widgetContainer) return;

        // Selection state (preserved across re-renders)
        if (!window.vhsCalendarSelection) {
            window.vhsCalendarSelection = { primaryDate: null, alternativeDates: [] };
        }
        let { primaryDate, alternativeDates } = window.vhsCalendarSelection;

        // Group slots by date for availability lookup
        // FIX: Use local date string generation to match the grid generation loop
        const toLocalYMD = (d) => {
            const year = d.getFullYear();
            const month = String(d.getMonth() + 1).padStart(2, '0');
            const day = String(d.getDate()).padStart(2, '0');
            return `${year}-${month}-${day}`;
        };

        const slotsByDate = new Map();
        getSlots().forEach(slot => {
            const dateKey = toLocalYMD(slot.date);
            if (!slotsByDate.has(dateKey)) {
                slotsByDate.set(dateKey, []);
            }
            slotsByDate.get(dateKey).push(slot);
        });

        // Get translation helper
        const t = (key, fallback) => window.i18n?.t(key) || fallback;
        const locale = window.i18n?.currentLang === 'en' ? 'en-GB' : 'de-DE';

        // Calculate date range based on week toggle
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const endDate = new Date(today);
        endDate.setDate(endDate.getDate() + (currentWeeks * 7));

        // Build calendar HTML with controls
        let html = `
            <div class="vhs-calendar">
                <div class="vhs-calendar__header">
                    <h4 class="vhs-calendar__title">${t('vhs.calendar.selectDates', 'Terminauswahl')}</h4>
                    <p class="vhs-calendar__instructions">
                        ${t('vhs.calendar.instructions', 'Klicken Sie auf Ihren Wunschtermin (dunkel). Weitere Klicks fügen Alternativen hinzu (heller). Graue Felder sind nicht verfügbar.')}
                    </p>
                </div>

                <!-- Week Toggle & Filters -->
                <div class="vhs-calendar__controls">
                    <div class="vhs-calendar__week-toggle">
                        <button type="button" class="vhs-calendar__btn ${currentWeeks === 2 ? 'vhs-calendar__btn--active' : ''}" data-weeks="2">
                            ${t('vhs.calendar.weeks2', '2 Wochen')}
                        </button>
                        <button type="button" class="vhs-calendar__btn ${currentWeeks === 4 ? 'vhs-calendar__btn--active' : ''}" data-weeks="4">
                            ${t('vhs.calendar.weeks4', '4 Wochen')}
                        </button>
                    </div>
                    <div class="vhs-calendar__filters">
                        <select id="vhs-filter-daytype" class="vhs-calendar__filter-select" aria-label="${t('vhs.calendar.filter.allDays', 'Filter by day type')}">
                            <option value="all" ${currentFilter.dayType === 'all' ? 'selected' : ''}>${t('vhs.calendar.filter.allDays', 'Alle Tage')}</option>
                            <option value="weekdays" ${currentFilter.dayType === 'weekdays' ? 'selected' : ''}>${t('vhs.calendar.filter.weekdays', 'Nur Wochentage')}</option>
                            <option value="weekend" ${currentFilter.dayType === 'weekend' ? 'selected' : ''}>${t('vhs.calendar.filter.weekend', 'Nur Wochenende')}</option>
                        </select>
                        <select id="vhs-filter-time" class="vhs-calendar__filter-select" aria-label="${t('vhs.calendar.filter.allTimes', 'Filter by time of day')}">
                            <option value="all" ${currentFilter.time === 'all' ? 'selected' : ''}>${t('vhs.calendar.filter.allTimes', 'Alle Zeiten')}</option>
                            <option value="morning" ${currentFilter.time === 'morning' ? 'selected' : ''}>${t('vhs.calendar.filter.morning', 'Vormittag')}</option>
                            <option value="afternoon" ${currentFilter.time === 'afternoon' ? 'selected' : ''}>${t('vhs.calendar.filter.afternoon', 'Nachmittag')}</option>
                            <option value="evening" ${currentFilter.time === 'evening' ? 'selected' : ''}>${t('vhs.calendar.filter.evening', 'Evening')}</option>
                        </select>
                    </div>
                </div>

                <div class="vhs-calendar__legend">
                    <span class="vhs-calendar__legend-item"><span class="vhs-calendar__legend-dot vhs-calendar__legend-dot--primary"></span>${t('vhs.calendar.primaryLabel', 'Wunschtermin')}</span>
                    <span class="vhs-calendar__legend-item"><span class="vhs-calendar__legend-dot vhs-calendar__legend-dot--alternative"></span>${t('vhs.calendar.alternativeLabel', 'Alternative')}</span>
                    <span class="vhs-calendar__legend-item"><span class="vhs-calendar__legend-dot vhs-calendar__legend-dot--blocked"></span>${t('vhs.calendar.blockedLabel', 'Nicht verfügbar')}</span>
                </div>
                <div class="vhs-calendar__weekdays">
                    <span>${t('vhs.calendar.weekdays.mon', 'Mo')}</span>
                    <span>${t('vhs.calendar.weekdays.tue', 'Di')}</span>
                    <span>${t('vhs.calendar.weekdays.wed', 'Mi')}</span>
                    <span>${t('vhs.calendar.weekdays.thu', 'Do')}</span>
                    <span>${t('vhs.calendar.weekdays.fri', 'Fr')}</span>
                    <span>${t('vhs.calendar.weekdays.sat', 'Sa')}</span>
                    <span>${t('vhs.calendar.weekdays.sun', 'So')}</span>
                </div>
                <div class="vhs-calendar__grid">`;

        // Find the Monday of the week containing today
        const startOfWeek = new Date(today);
        const dayOfWeek = today.getDay();
        const daysToMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
        startOfWeek.setDate(startOfWeek.getDate() - daysToMonday);

        // Calculate number of days to show (add 1 extra week to fill grid)
        const totalDays = (currentWeeks + 1) * 7;

        // Generate days
        for (let i = 0; i < totalDays; i++) {
            const date = new Date(startOfWeek);
            date.setDate(startOfWeek.getDate() + i);

            // FIX: Use manual YYYY-MM-DD generation to match slotsByDate and avoid ISO/UTC shift
            const dateKey = toLocalYMD(date);

            const dow = date.getDay(); // 0=Sun, 1=Mon, ...

            const isPast = date < today;
            const isOutOfRange = date > endDate;
            const isAvailable = slotsByDate.has(dateKey) && slotsByDate.get(dateKey).length > 0;

            // Apply day type filter
            let isFilteredOut = false;
            if (currentFilter.dayType === 'weekdays' && (dow === 0 || dow === 6)) {
                isFilteredOut = true;
            } else if (currentFilter.dayType === 'weekend' && dow !== 0 && dow !== 6) {
                isFilteredOut = true;
            }

            const isBlocked = !isAvailable || isPast || isOutOfRange || isFilteredOut;

            const dayNumber = date.getDate();
            const isToday = date.toDateString() === today.toDateString();
            const month = date.toLocaleDateString(locale, { month: 'short' });
            const showMonth = dayNumber === 1 || i === 0;

            let classes = 'vhs-calendar__day';
            if (isBlocked) classes += ' vhs-calendar__day--blocked';
            if (isPast) classes += ' vhs-calendar__day--past';
            if (isToday) classes += ' vhs-calendar__day--today';
            if (isFilteredOut && !isPast) classes += ' vhs-calendar__day--filtered';
            if (primaryDate === dateKey) classes += ' vhs-calendar__day--primary';
            if (alternativeDates.includes(dateKey)) classes += ' vhs-calendar__day--alternative';

            html += `
                <div class="${classes}" data-date="${dateKey}" ${isBlocked ? '' : 'tabindex="0"'}>
                    <span class="vhs-calendar__day-number">${dayNumber}</span>
                    ${showMonth ? `<span class="vhs-calendar__day-month">${month}</span>` : ''}
                </div>`;
        }

        html += `
                </div>
                <div class="vhs-calendar__selection">
                    <div class="vhs-calendar__selection-primary">
                        <label>${t('vhs.calendar.selectedPrimary', 'Wunschtermin:')}</label>
                        <span id="vhs-primary-display">-</span>
                    </div>
                    <div class="vhs-calendar__selection-alternatives">
                        <label>${t('vhs.calendar.selectedAlternatives', 'Alternativen:')}</label>
                        <span id="vhs-alternatives-display">-</span>
                    </div>
                </div>
            </div>`;

        widgetContainer.innerHTML = html;

        // Add click handlers
        const grid = widgetContainer.querySelector('.vhs-calendar__grid');
        const primaryDisplay = document.getElementById('vhs-primary-display');
        const alternativesDisplay = document.getElementById('vhs-alternatives-display');

        // Helper function to parse date string YYYY-MM-DD as local date (not UTC)
        const parseLocalDate = (dateStr) => {
            const [year, month, day] = dateStr.split('-').map(Number);
            return new Date(year, month - 1, day); // month is 0-indexed
        };

        const updateDisplay = () => {
            if (primaryDate) {
                const d = parseLocalDate(primaryDate);
                primaryDisplay.textContent = d.toLocaleDateString(locale, { weekday: 'short', day: 'numeric', month: 'short' });
            } else {
                primaryDisplay.textContent = '-';
            }

            if (alternativeDates.length > 0) {
                alternativesDisplay.textContent = alternativeDates.map(dateKey => {
                    const d = parseLocalDate(dateKey);
                    return d.toLocaleDateString(locale, { weekday: 'short', day: 'numeric', month: 'short' });
                }).join(', ');
            } else {
                alternativesDisplay.textContent = '-';
            }

            // Update hidden form fields
            const primaryInput = document.getElementById('booking-preferred-date');
            const alternativesInput = document.getElementById('booking-alternative-dates');
            if (primaryInput) primaryInput.value = primaryDate || '';
            if (alternativesInput) alternativesInput.value = alternativeDates.join(',');

            // Update booking form visible display
            const bookingHint = document.getElementById('booking-calendar-hint');
            const bookingSelectedDates = document.getElementById('booking-selected-dates');
            const bookingPrimaryDisplay = document.getElementById('booking-primary-display');
            const bookingAlternativesDisplay = document.getElementById('booking-alternatives-display');

            if (primaryDate) {
                // Hide hint, show selected dates
                if (bookingHint) bookingHint.style.display = 'none';
                if (bookingSelectedDates) bookingSelectedDates.style.display = 'block';

                // Update booking form displays
                if (bookingPrimaryDisplay) {
                    const d = parseLocalDate(primaryDate);
                    bookingPrimaryDisplay.textContent = d.toLocaleDateString(locale, { weekday: 'short', day: 'numeric', month: 'short' });
                }
                if (bookingAlternativesDisplay) {
                    if (alternativeDates.length > 0) {
                        bookingAlternativesDisplay.textContent = alternativeDates.map(dateKey => {
                            const d = parseLocalDate(dateKey);
                            return d.toLocaleDateString(locale, { weekday: 'short', day: 'numeric', month: 'short' });
                        }).join(', ');
                    } else {
                        bookingAlternativesDisplay.textContent = '-';
                    }
                }

                // NEW: Update time options if in specific mode
                const timeTypeSpecific = document.querySelector('input[name="timePreferenceType"][value="specific"]');
                const timeSelect = document.getElementById('booking-preferred-time');
                if (timeTypeSpecific && timeTypeSpecific.checked && timeSelect) {
                    updateTimeOptions(primaryDate, timeSelect);
                }
            } else {
                // Show hint, hide selected dates
                if (bookingHint) bookingHint.style.display = 'block';
                if (bookingSelectedDates) bookingSelectedDates.style.display = 'none';
            }
        };

        const updateDayClasses = () => {
            grid.querySelectorAll('.vhs-calendar__day').forEach(dayEl => {
                const dateKey = dayEl.getAttribute('data-date');
                dayEl.classList.remove('vhs-calendar__day--primary', 'vhs-calendar__day--alternative');
                if (dateKey === primaryDate) {
                    dayEl.classList.add('vhs-calendar__day--primary');
                } else if (alternativeDates.includes(dateKey)) {
                    dayEl.classList.add('vhs-calendar__day--alternative');
                }
            });
        };

        grid.querySelectorAll('.vhs-calendar__day:not(.vhs-calendar__day--blocked)').forEach(dayEl => {
            dayEl.addEventListener('click', () => {
                const dateKey = dayEl.getAttribute('data-date');

                if (dateKey === primaryDate) {
                    // Clicking primary again deselects it
                    primaryDate = null;
                    window.vhsCalendarSelection.primaryDate = null;
                } else if (alternativeDates.includes(dateKey)) {
                    // Clicking alternative removes it
                    alternativeDates = alternativeDates.filter(d => d !== dateKey);
                    window.vhsCalendarSelection.alternativeDates = alternativeDates;
                } else if (!primaryDate) {
                    // No primary yet - set this as primary
                    primaryDate = dateKey;
                    window.vhsCalendarSelection.primaryDate = dateKey;
                } else {
                    // Add as alternative (max 3)
                    if (alternativeDates.length < 3) {
                        alternativeDates.push(dateKey);
                        window.vhsCalendarSelection.alternativeDates = alternativeDates;
                    }
                }

                updateDayClasses();
                updateDisplay();
            });

            // Keyboard accessibility
            dayEl.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    dayEl.click();
                }
            });
        });

        // Week toggle event listeners
        widgetContainer.querySelectorAll('.vhs-calendar__btn[data-weeks]').forEach(btn => {
            btn.addEventListener('click', () => {
                const weeks = parseInt(btn.getAttribute('data-weeks'), 10);
                if (weeks !== currentWeeks) {
                    currentWeeks = weeks;
                    renderCalendarWidget(); // Re-render
                }
            });
        });

        // Filter event listeners
        const dayTypeFilter = document.getElementById('vhs-filter-daytype');
        const timeFilter = document.getElementById('vhs-filter-time');

        if (dayTypeFilter) {
            dayTypeFilter.addEventListener('change', () => {
                currentFilter.dayType = dayTypeFilter.value;
                renderCalendarWidget(); // Re-render
            });
        }

        if (timeFilter) {
            timeFilter.addEventListener('change', () => {
                currentFilter.time = timeFilter.value;
                renderCalendarWidget(); // Re-render
            });
        }

        // Update display on initial render
        updateDisplay();
    };

    /**
     * Update form fields based on available slots
     */
    const updateFormFields = () => {
        const dateSelect = document.getElementById('booking-preferred-date');
        const timeSelect = document.getElementById('booking-preferred-time');

        if (!dateSelect || !timeSelect) return;

        // Clear and populate Date Select
        // Save current selection if valid
        const currentValue = dateSelect.value;
        dateSelect.innerHTML = '<option value="" disabled selected data-i18n="vhs.booking.form.dateSelect">Bitte Datum wählen...</option>';

        // Get unique available dates
        const uniqueDates = [...new Set(getSlots().map(slot => slot.date.toISOString().split('T')[0]))];

        uniqueDates.sort().forEach(dateStr => {
            const dateObj = new Date(dateStr);
            const dateLabel = dateObj.toLocaleDateString(window.i18n?.currentLang || 'de-DE', {
                weekday: 'long',
                year: 'numeric',
                month: '2-digit',
                day: '2-digit'
            });

            const option = document.createElement('option');
            option.value = dateStr;
            option.textContent = dateLabel;
            dateSelect.appendChild(option);
        });

        // Restore selection if still available
        if (uniqueDates.includes(currentValue)) {
            dateSelect.value = currentValue;
        }

        // Update time options on change
        dateSelect.addEventListener('change', (e) => {
            const selectedDate = e.target.value;
            updateTimeOptions(selectedDate, timeSelect);
        });

        // Re-apply translations for the placeholder
        if (window.i18n && window.i18n.applyTranslations) {
            window.i18n.applyTranslations();
        }
    };

    /**
     * Update time select options based on selected date
     */
    const updateTimeOptions = (selectedDate, timeSelect) => {
        // Clear existing options except the first one
        while (timeSelect.options.length > 1) {
            timeSelect.remove(1);
        }

        // Find available slots for selected date
        const slots = getSlots().filter(slot =>
            slot.date.toISOString().split('T')[0] === selectedDate
        );

        if (slots.length === 0) {
            // No slots available, disable time select
            timeSelect.disabled = true;
            return;
        }

        timeSelect.disabled = false;

        // Add time options based on availability
        slots.forEach(slot => {
            const option = document.createElement('option');
            option.value = `${slot.start}-${slot.end}`;
            option.textContent = `${slot.start} - ${slot.end} Uhr`;
            timeSelect.appendChild(option);
        });
    };

    /**
     * Show calendar error message
     */
    const showCalendarError = (customMessage = null) => {
        const widgetContainer = document.getElementById('vhs-calendar-widget');
        if (widgetContainer) {
            const message = customMessage || (window.i18n?.t('vhs.calendar.errorConnection') || 'Keine Verbindung zum Kalender. Bitte stellen Sie eine manuelle Anfrage.');
            widgetContainer.innerHTML = `
                <div class="vhs-calendar-error">
                    ${window.fabIcon ? window.fabIcon("bx-error-circle", "") : ""}
                    <p>${customMessage ? message : '<span data-i18n="vhs.calendar.errorConnection">Keine Verbindung zum Kalender. Bitte stellen Sie eine manuelle Anfrage.</span>'}</p>
                </div>
            `;
            if (window.i18n) {
                window.i18n.applyTranslations();
            }
        }
    };

    /**
     * Setup form filters
     */
    /**
     * Setup form filters
     */
    const setupFormFilters = () => {
        const timeSelect = document.getElementById('booking-preferred-time');
        const specificRadio = document.querySelector('input[name="timePreferenceType"][value="specific"]');
        const flexibleRadio = document.querySelector('input[name="timePreferenceType"][value="flexible"]');

        if (!timeSelect || !specificRadio || !flexibleRadio) return;

        const handleTypeChange = () => {
            if (specificRadio.checked) {
                // Switch to specific: populate with calculated slots
                const date = window.vhsCalendarSelection?.primaryDate;
                updateTimeOptions(date, timeSelect);
            } else {
                // Switch to flexible: restore static options
                timeSelect.innerHTML = '';
                timeSelect.disabled = false;

                const t = (key, def) => window.i18n?.t(key) || def;

                // Add default option
                const defaultOpt = document.createElement('option');
                defaultOpt.value = "";
                defaultOpt.textContent = t('vhs.booking.form.timeSelect', "Bitte wählen...");
                timeSelect.appendChild(defaultOpt);

                // Morning
                const morn = document.createElement('option');
                morn.value = "morning";
                morn.textContent = t('vhs.booking.form.timeMorning', "Vormittag (10:00 - 12:00)");
                timeSelect.appendChild(morn);

                // Afternoon
                const aft = document.createElement('option');
                aft.value = "afternoon";
                aft.textContent = t('vhs.booking.form.timeAfternoon', "Nachmittag (12:00 - 18:00)");
                timeSelect.appendChild(aft);

                // Evening
                const eve = document.createElement('option');
                eve.value = "evening";
                eve.textContent = t('vhs.booking.form.timeEvening', "Abend (18:00 - 21:00)");
                timeSelect.appendChild(eve);
            }
        };

        specificRadio.addEventListener('change', handleTypeChange);
        flexibleRadio.addEventListener('change', handleTypeChange);

        // Initial run
        handleTypeChange();
    };

    return { renderCalendarWidget, updateFormFields, updateTimeOptions, showCalendarError, setupFormFilters };
};
