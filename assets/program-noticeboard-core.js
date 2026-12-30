/* Pure noticeboard search and timetable-density helpers shared with Node tests. */
(function (root) {
  const { eventSpan, previousDay } = root.BurnigatorTimetable || require('./timetable-core.js');

  function searchableText(item) {
    return [item.event?.text, item.location, item.event?.host, item.event?.description]
      .filter(Boolean)
      .join(' ')
      .toLocaleLowerCase(item.locale || 'de');
  }

  function matchesSearch(item, query, locale = 'de') {
    const needle = String(query || '').trim().toLocaleLowerCase(locale);
    return !needle || searchableText({ ...item, locale }).includes(needle);
  }

  function buildNoticeboardItems(
    data,
    day,
    visible = () => true,
    dayKeys = root.BurnigatorTimetable?.DAY_KEYS
  ) {
    const items = [];
    const addProgram = (ownerId, location, program, sourceDay, carry = false) => {
      (Array.isArray(program?.[sourceDay]) ? program[sourceDay] : []).forEach((event) => {
        if (!event || !visible(ownerId, sourceDay, event)) return;
        const span = eventSpan(event);
        if (carry) {
          if (span.overnight && span.carryEnd > 0)
            items.push({
              ownerId,
              location,
              event,
              day: sourceDay,
              start: 0,
              end: span.carryEnd,
              continued: true,
            });
        } else {
          items.push({
            ownerId,
            location,
            event,
            day: sourceDay,
            start: span.start,
            end: span.end,
            continued: false,
            overnight: span.overnight,
          });
        }
      });
    };
    const prev = previousDay(day, dayKeys);
    (data.pois || []).filter((poi) => poi.hasProgram).forEach((poi) => {
      addProgram(poi.id, poi.name || '', poi.program, day);
      addProgram(poi.id, poi.name || '', poi.program, prev, true);
    });
    (data.timelines || []).forEach((timeline) => {
      addProgram(timeline.id, timeline.name || '', timeline.program, day);
      addProgram(timeline.id, timeline.name || '', timeline.program, prev, true);
    });
    return items.sort(
      (a, b) => a.start - b.start || String(a.event.text).localeCompare(String(b.event.text))
    );
  }

  function calculateDensity(items, query = '', locale = 'de', threshold = { medium: 2, high: 4 }) {
    const slots = Array.from({ length: 96 }, (_, index) => {
      const start = index * 15;
      const count = items.filter(
        (item) =>
          matchesSearch(item, query, locale) && item.start < start + 15 && start < item.end
      ).length;
      const level = count >= threshold.high ? 'high' : count >= threshold.medium ? 'medium' : 'low';
      return { start, count, level };
    });
    return slots;
  }

  function filterItems(items, query, locale = 'de') {
    return items.filter((item) => matchesSearch(item, query, locale));
  }

  function upcomingItems(items, minute) {
    return items.filter((item) => item.end > minute);
  }

  const api = { matchesSearch, buildNoticeboardItems, calculateDensity, filterItems, upcomingItems };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.BurnigatorNoticeboardCore = api;
})(typeof window !== 'undefined' ? window : globalThis);
