/* Responsive programme noticeboard. Data and detail actions are supplied by map.js. */
(function (root) {
  function create(ctx) {
    const host = document.getElementById('noticeboard-content');
    if (!host) return { render() {} };
    const { data, days, visible, isFavorite, openDetails } = ctx;
    let selectedDay = '';
    let query = '';
    const make = (tag, className, text) => {
      const el = document.createElement(tag);
      if (className) el.className = className;
      if (text !== undefined) el.textContent = text;
      return el;
    };
    const t = (key) => root.AppI18n.t(key);
    const scrollToItem = (item) => {
      if (!item) return;
      const key = item.ownerId + ':' + item.day + ':' + item.event.id;
      const card = [...host.querySelectorAll('.noticeboard-card')].find(
        (candidate) => candidate.dataset.eventKey === key
      );
      card?.scrollIntoView({ block: 'center', behavior: 'smooth' });
      card?.querySelector('.noticeboard-title')?.focus({ preventScroll: true });
    };
    const render = () => {
      const core = root.BurnigatorNoticeboardCore;
      const availableDays = days.filter((day) => core.buildNoticeboardItems(data, day).length);
      if (!availableDays.includes(selectedDay)) selectedDay = availableDays[0] || '';
      host.replaceChildren();
      const toolbar = make('div', 'noticeboard-toolbar');
      const searchLabel = make('label', 'noticeboard-search-label');
      const label = make('span', '', t('noticeboardSearch'));
      label.dataset.i18n = 'noticeboardSearch';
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
        host.querySelector('.noticeboard-search')?.focus({ preventScroll: true });
      };
      searchLabel.append(label, search);
      toolbar.appendChild(searchLabel);
      const dayPicker = make('div', 'noticeboard-days');
      dayPicker.setAttribute('role', 'group');
      dayPicker.setAttribute('aria-label', t('noticeboardDay'));
      dayPicker.dataset.i18nAria = 'noticeboardDay';
      availableDays.forEach((day) => {
        const key = 'day' + day[0].toUpperCase() + day.slice(1);
        const button = make('button', 'chip-button noticeboard-day', t(key));
        button.type = 'button';
        button.dataset.i18n = key;
        button.setAttribute('aria-pressed', String(day === selectedDay));
        button.classList.toggle('active', day === selectedDay);
        button.onclick = () => {
          selectedDay = day;
          render();
          host.querySelector('.noticeboard-day.active')?.focus({ preventScroll: true });
        };
        dayPicker.appendChild(button);
      });
      toolbar.appendChild(dayPicker);
      host.appendChild(toolbar);
      const items = selectedDay ? core.buildNoticeboardItems(data, selectedDay, visible) : [];
      const filtered = core.filterItems(items, query, root.AppI18n.lang());
      const density = make('section', 'noticeboard-density');
      const densityTitle = make('h2', '', t('programmeDensity'));
      densityTitle.dataset.i18n = 'programmeDensity';
      density.appendChild(densityTitle);
      const densityHint = make('p', 'noticeboard-density-hint', t('programmeDensityHint'));
      densityHint.dataset.i18n = 'programmeDensityHint';
      density.appendChild(densityHint);
      const densityBar = make('div', 'noticeboard-density-bar');
      densityBar.setAttribute('role', 'group');
      densityBar.setAttribute('aria-label', t('programmeDensity'));
      core.calculateDensity(items, query, root.AppI18n.lang()).forEach((slot) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'button-light noticeboard-density-slot density-' + slot.level;
        button.dataset.minute = String(slot.start);
        const time =
          String(Math.floor(slot.start / 60)).padStart(2, '0') +
          ':' +
          String(slot.start % 60).padStart(2, '0');
        const levelKey = 'density' + slot.level[0].toUpperCase() + slot.level.slice(1);
        button.setAttribute(
          'aria-label',
          t('densitySlotLabel')
            .replace('{time}', time)
            .replace('{level}', t(levelKey))
            .replace('{count}', String(slot.count))
        );
        button.title = button.getAttribute('aria-label');
        button.onclick = () => {
          const target = filtered.find((item) => item.start <= slot.start && slot.start < item.end);
          if (target) scrollToItem(target);
          else {
            const next = filtered.find((item) => item.start >= slot.start);
            scrollToItem(next);
          }
        };
        densityBar.appendChild(button);
      });
      density.appendChild(densityBar);
      const legend = make('ul', 'noticeboard-density-legend');
      ['low', 'medium', 'high'].forEach((level) => {
        const key = 'density' + level[0].toUpperCase() + level.slice(1);
        const item = make('li', 'density-legend-' + level, t(key));
        item.dataset.i18n = key;
        legend.appendChild(item);
      });
      density.appendChild(legend);
      host.appendChild(density);
      const list = make('div', 'noticeboard-list');
      list.setAttribute('aria-live', 'polite');
      if (!filtered.length) {
        const empty = make('p', 'noticeboard-empty', t('noticeboardNoResults'));
        empty.dataset.i18n = 'noticeboardNoResults';
        list.appendChild(empty);
      }
      filtered.forEach((item) => {
        const card = make('article', 'noticeboard-card');
        card.dataset.eventKey = item.ownerId + ':' + item.day + ':' + item.event.id;
        const timeLabel =
          (item.continued ? '← ' : '') +
          (item.event.start || item.event.time || '') +
          (item.event.end ? '–' + item.event.end : '') +
          (item.overnight ? ' →' : '');
        const time = make('p', 'noticeboard-time', timeLabel);
        const title = document.createElement('button');
        title.type = 'button';
        title.className = 'noticeboard-title button-text';
        title.textContent = item.event.text || t('eventTitle');
        title.onclick = () => openDetails(title, item);
        const location = make('p', 'noticeboard-location', item.location);
        const statusValue = [
          'none',
          'open',
          'soldOut',
          'closed',
          'unknown',
        ].includes(item.event.registrationStatus)
          ? item.event.registrationStatus
          : 'unknown';
        const statusKey = 'registration' + statusValue[0].toUpperCase() + statusValue.slice(1);
        const registration = make('p', 'noticeboard-registration');
        const status = make('span', 'registration-status', t(statusKey));
        status.dataset.i18n = statusKey;
        registration.appendChild(status);
        if (Number.isInteger(item.event.placesRemaining)) {
          const labelKey = Number.isInteger(item.event.capacity) ? 'placesRemainingOf' : 'placesRemaining';
          const placeLabel = Number.isInteger(item.event.capacity)
            ? t(labelKey)
                .replace('{remaining}', String(item.event.placesRemaining))
                .replace('{capacity}', String(item.event.capacity))
            : t(labelKey).replace('{count}', String(item.event.placesRemaining));
          registration.append(' · ', placeLabel);
        }
        if (item.event.registrationUrl) {
          const link = make('a', 'noticeboard-registration-link button-text', t('registrationLinkAction'));
          link.href = item.event.registrationUrl;
          link.target = '_blank';
          link.rel = 'noopener noreferrer';
          card.appendChild(link);
        }
        if (item.event.description)
          card.appendChild(make('p', 'noticeboard-description', item.event.description));
        if (item.event.host)
          card.appendChild(
            make('p', 'noticeboard-host', t('eventHostLabel') + ': ' + item.event.host)
          );
        card.prepend(time, title, location, registration);
        if (isFavorite(item.ownerId, item.day, item.event)) card.classList.add('is-favorite');
        list.appendChild(card);
      });
      host.appendChild(list);
    };
    return { render };
  }
  root.BurnigatorNoticeboard = { create };
})(window);
