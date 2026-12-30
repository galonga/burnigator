/* Minimal current-day programme board with live clock and a compact list. */
(function (root) {
  function create(ctx) {
    const host = document.getElementById('noticeboard-content');
    if (!host) return { render() {} };
    const { data, visible, isFavorite, openDetails } = ctx;
    const registrationStatuses = root.BurnigatorProgramRegistration;
    let query = '';
    const t = (key) => root.AppI18n.t(key);
    const make = (tag, className, text) => {
      const el = document.createElement(tag);
      if (className) el.className = className;
      if (text !== undefined) el.textContent = text;
      return el;
    };
    const currentDay = () => {
      const weekdays = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
      return weekdays[new Date().getDay()];
    };
    const currentMinute = () => {
      const now = new Date();
      return now.getHours() * 60 + now.getMinutes();
    };
    const scrollToItem = (item) => {
      if (!item) return;
      const key = item.ownerId + ':' + item.day + ':' + item.event.id;
      const row = [...host.querySelectorAll('.noticeboard-row')].find(
        (candidate) => candidate.dataset.eventKey === key
      );
      row?.scrollIntoView({ block: 'center', behavior: 'smooth' });
      row?.querySelector('.noticeboard-title')?.focus({ preventScroll: true });
    };
    const renderClock = () => {
      const now = new Date();
      const clock = host.querySelector('.noticeboard-clock');
      const date = host.querySelector('.noticeboard-date');
      if (clock) {
        clock.dateTime = now.toISOString();
        clock.textContent = new Intl.DateTimeFormat(root.AppI18n.lang() === 'de' ? 'de-DE' : 'en-GB', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        }).format(now);
      }
      if (date) {
        date.textContent = new Intl.DateTimeFormat(root.AppI18n.lang() === 'de' ? 'de-DE' : 'en-GB', {
          weekday: 'long',
          day: 'numeric',
          month: 'long',
        }).format(now);
      }
    };
    const restoreFocus = (state) => {
      if (!state) return;
      let next;
      if (state.type === 'search') next = host.querySelector('.noticeboard-search');
      else if (state.type === 'event') {
        next = [...host.querySelectorAll('.noticeboard-row')]
          .find((row) => row.dataset.eventKey === state.key)
          ?.querySelector('.noticeboard-title');
      } else if (state.type === 'density') {
        next = [...host.querySelectorAll('.noticeboard-density-hour')].find(
          (button) => button.dataset.hour === state.hour
        );
      }
      if (!next) return;
      next.focus({ preventScroll: true });
      if (state.type === 'search' && Number.isInteger(state.start)) {
        next.setSelectionRange(state.start, state.end);
      }
    };
    const render = () => {
      const active = document.activeElement;
      const focusState = host.contains(active)
        ? active.classList.contains('noticeboard-search')
          ? { type: 'search', start: active.selectionStart, end: active.selectionEnd }
          : active.classList.contains('noticeboard-title')
            ? { type: 'event', key: active.closest('.noticeboard-row')?.dataset.eventKey }
            : active.classList.contains('noticeboard-density-hour')
              ? { type: 'density', hour: active.dataset.hour }
              : null
        : null;
      const day = currentDay();
      const minute = currentMinute();
      const dayItems = root.BurnigatorNoticeboardCore.buildNoticeboardItems(data, day, visible);
      const items = root.BurnigatorNoticeboardCore.upcomingItems(dayItems, minute);
      const filtered = root.BurnigatorNoticeboardCore.filterItems(items, query, root.AppI18n.lang());
      host.replaceChildren();

      const heading = make('header', 'noticeboard-board-head');
      const identity = make('div', 'noticeboard-board-identity');
      const title = make('h2', '', t('noticeboardTab'));
      title.dataset.i18n = 'noticeboardTab';
      const eventTitle = make('p', 'noticeboard-event-title', data.title || t('map'));
      const clockBlock = make('div', 'noticeboard-board-clock');
      const clock = document.createElement('time');
      clock.className = 'noticeboard-clock';
      const date = make('p', 'noticeboard-date');
      identity.append(title, eventTitle);
      clockBlock.append(clock, date);
      heading.append(identity, clockBlock);
      host.appendChild(heading);

      const searchLabel = make('label', 'noticeboard-search-label');
      const searchCaption = make('span', '', t('noticeboardSearch'));
      searchCaption.dataset.i18n = 'noticeboardSearch';
      const search = document.createElement('input');
      search.type = 'search';
      search.className = 'noticeboard-search';
      search.value = query;
      search.placeholder = t('noticeboardSearchPlaceholder');
      search.dataset.i18nPlaceholder = 'noticeboardSearchPlaceholder';
      search.setAttribute('aria-label', t('noticeboardSearch'));
      search.oninput = () => {
        query = search.value;
        render();
      };
      searchLabel.append(searchCaption, search);
      host.appendChild(searchLabel);

      const density = make('section', 'noticeboard-density');
      const densityHead = make('div', 'noticeboard-density-head');
      const densityTitle = make('h2', '', t('programmeDensity'));
      densityTitle.dataset.i18n = 'programmeDensity';
      densityTitle.id = 'noticeboard-density-title';
      const densityHint = make('p', 'noticeboard-sr-only', t('programmeDensityHint'));
      densityHint.dataset.i18n = 'programmeDensityHint';
      densityHint.id = 'noticeboard-density-description';
      const legend = make('ul', 'noticeboard-density-legend');
      ['low', 'medium', 'high'].forEach((level) => {
        const key = 'density' + level[0].toUpperCase() + level.slice(1);
        const item = make('li', 'density-legend-' + level, t(key));
        item.dataset.i18n = key;
        legend.appendChild(item);
      });
      densityHead.append(densityTitle, legend);
      density.append(densityHead, densityHint);
      const densityTrack = make('div', 'noticeboard-density-track');
      const densityBar = make('div', 'noticeboard-density-bar');
      densityBar.setAttribute('role', 'group');
      densityBar.setAttribute('aria-label', t('programmeDensity'));
      densityBar.setAttribute('aria-labelledby', densityTitle.id);
      densityBar.setAttribute('aria-describedby', densityHint.id);
      const densitySlots = root.BurnigatorNoticeboardCore.calculateDensity(
        dayItems,
        query,
        root.AppI18n.lang()
      );
      for (let hour = 0; hour < 24; hour++) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'button-light noticeboard-density-hour';
        button.dataset.hour = String(hour);
        const hourSlots = densitySlots.slice(hour * 4, hour * 4 + 4);
        const quarterLabels = hourSlots.map((slot) => {
          const time = String(Math.floor(slot.start / 60)).padStart(2, '0') + ':' + String(slot.start % 60).padStart(2, '0');
          const levelKey = 'density' + slot.level[0].toUpperCase() + slot.level.slice(1);
          return t('densitySlotLabel')
            .replace('{time}', time)
            .replace('{level}', t(levelKey))
            .replace('{count}', String(slot.count));
        });
        const hourLabel = String(hour).padStart(2, '0') + ':00–' + String(hour + 1).padStart(2, '0') + ':00';
        let selectedQuarter = 0;
        const syncQuarter = () => {
          button.setAttribute('aria-valuenow', String(selectedQuarter));
          button.setAttribute('aria-valuetext', quarterLabels[selectedQuarter]);
        };
        button.setAttribute('role', 'slider');
        button.setAttribute('aria-label', hourLabel + ' · ' + quarterLabels.join('; '));
        button.setAttribute('aria-valuemin', '0');
        button.setAttribute('aria-valuemax', '3');
        syncQuarter();
        button.title = hourLabel + ': ' + quarterLabels.join(' · ');
        hourSlots.forEach((slot) => {
          const quarter = make('span', 'noticeboard-density-quarter density-' + slot.level);
          quarter.setAttribute('aria-hidden', 'true');
          button.appendChild(quarter);
        });
        button.onkeydown = (event) => {
          if (event.key === 'ArrowRight' || event.key === 'ArrowUp') {
            event.preventDefault();
            selectedQuarter = Math.min(3, selectedQuarter + 1);
            syncQuarter();
          } else if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') {
            event.preventDefault();
            selectedQuarter = Math.max(0, selectedQuarter - 1);
            syncQuarter();
          } else if (event.key === 'Home') {
            event.preventDefault();
            selectedQuarter = 0;
            syncQuarter();
          } else if (event.key === 'End') {
            event.preventDefault();
            selectedQuarter = 3;
            syncQuarter();
          }
        };
        button.onclick = (event) => {
          if (event.detail !== 0) {
            const rect = button.getBoundingClientRect();
            const offset = event.clientX - rect.left;
            selectedQuarter = Math.max(0, Math.min(3, Math.floor((offset / rect.width) * 4)));
            syncQuarter();
          }
          const slot = hourSlots[selectedQuarter];
          const target = filtered.find((item) => item.start <= slot.start && slot.start < item.end);
          scrollToItem(target || filtered.find((item) => item.start >= slot.start));
        };
        densityBar.appendChild(button);
      }
      densityTrack.appendChild(densityBar);
      const densityAxis = make('div', 'noticeboard-density-axis');
      densityAxis.setAttribute('aria-hidden', 'true');
      for (let hour = 0; hour < 24; hour++) {
        densityAxis.appendChild(make('span', '', String(hour).padStart(2, '0')));
      }
      densityTrack.appendChild(densityAxis);
      density.appendChild(densityTrack);
      host.appendChild(density);

      const columns = make('div', 'noticeboard-columns');
      ['noticeboardTimeColumn', 'noticeboardEventColumn', 'noticeboardPlaceColumn', 'noticeboardNoteColumn'].forEach((key) => {
        const label = make('span', '', t(key));
        label.dataset.i18n = key;
        columns.appendChild(label);
      });
      host.appendChild(columns);
      const list = make('ol', 'noticeboard-list');
      list.setAttribute('aria-label', t('noticeboardListLabel'));
      list.dataset.i18nAria = 'noticeboardListLabel';
      list.setAttribute('aria-live', 'polite');
      if (!filtered.length) {
        const emptyKey = query ? 'noticeboardNoMatchesToday' : 'noticeboardNoUpcoming';
        const empty = make('li', 'noticeboard-empty', t(emptyKey));
        empty.dataset.i18n = emptyKey;
        list.appendChild(empty);
      }
      filtered.forEach((item) => {
        const row = make('li', 'noticeboard-row');
        row.dataset.eventKey = item.ownerId + ':' + item.day + ':' + item.event.id;
        const timeLabel =
          (item.continued ? '← ' : '') +
          (item.event.start || item.event.time || '') +
          (item.event.end ? '–' + item.event.end : '') +
          (item.overnight ? ' →' : '');
        const time = document.createElement('time');
        time.className = 'noticeboard-time';
        time.textContent = timeLabel;
        const title = document.createElement('button');
        title.type = 'button';
        title.className = 'noticeboard-title button-text';
        title.textContent = item.event.text || t('eventTitle');
        openDetails(title, item);
        const location = make('span', 'noticeboard-location', item.location);
        location.setAttribute('role', 'group');
        location.setAttribute('aria-label', t('noticeboardPlaceColumn') + ': ' + item.location);
        const note = make('div', 'noticeboard-note');
        note.setAttribute('role', 'group');
        note.setAttribute('aria-label', t('noticeboardNoteColumn'));
        const status = make(
          'span',
          'noticeboard-registration',
          t(registrationStatuses.statusKey(item.event.registrationStatus))
        );
        status.dataset.i18n = registrationStatuses.statusKey(item.event.registrationStatus);
        note.appendChild(status);
        if (Number.isInteger(item.event.placesRemaining)) {
          const count = Number.isInteger(item.event.capacity)
            ? t('placesRemainingOf')
                .replace('{remaining}', String(item.event.placesRemaining))
                .replace('{capacity}', String(item.event.capacity))
            : t('placesRemaining').replace('{count}', String(item.event.placesRemaining));
          note.append(' · ', count);
        }
        if (item.event.host) {
          note.appendChild(make('p', 'noticeboard-host', t('eventHostLabel') + ': ' + item.event.host));
        }
        if (item.event.description) {
          note.appendChild(make('p', 'noticeboard-description', item.event.description));
        }
        if (item.event.registrationUrl) {
          const link = make('a', 'noticeboard-registration-link button-text', t('registrationLinkAction'));
          link.href = item.event.registrationUrl;
          link.target = '_blank';
          link.rel = 'noopener noreferrer';
          note.appendChild(link);
        }
        row.append(time, title, location, note);
        if (isFavorite(item.ownerId, item.day, item.event)) row.classList.add('is-favorite');
        list.appendChild(row);
      });
      host.appendChild(list);
      renderClock();
      restoreFocus(focusState);
    };
    render();
    window.setInterval(renderClock, 1000);
    window.setInterval(render, 60_000);
    return { render };
  }
  root.BurnigatorNoticeboard = { create };
})(window);
