'use strict';
const assert = require('node:assert/strict');
const {
  buildNoticeboardItems,
  calculateDensity,
  filterItems,
  upcomingItems,
} = require('../assets/program-noticeboard-core.js');

const data = {
  pois: [
    { id: 'place1', name: 'Main Hall', hasProgram: true, program: {
      fri: [
        { id: 'finished', start: '08:00', end: '09:00', text: 'Finished event' },
        { id: 'late', start: '22:00', end: '02:00', text: 'Night workshop', host: 'Ada', description: 'Quiet crafts' },
        { id: 'market', start: '10:00', end: '11:00', text: 'Morning market', host: 'Bo', description: 'Local food' },
      ],
      sat: [{ id: 'talk', start: '01:00', end: '01:30', text: 'Night talk', host: 'Ada', description: 'Stories' }],
    } },
  ],
  timelines: [{ id: 'timeline1', name: 'Garden', program: { fri: [
    { id: 'music', start: '10:15', end: '10:45', text: 'Music', host: 'Cy', description: 'Live set' },
  ] } }],
};

const friday = buildNoticeboardItems(data, 'fri');
assert.equal(friday.length, 4, 'all same-day place and independent timeline events are included');
assert.equal(filterItems(friday, 'main hall').length, 3, 'search matches the event location');
assert.equal(filterItems(friday, 'ada').length, 1, 'search matches the host');
assert.equal(filterItems(friday, 'quiet crafts').length, 1, 'search matches the description');
assert.equal(filterItems(friday, 'night workshop').length, 1, 'search matches the title');
assert.deepEqual(
  upcomingItems(friday, 630).map((item) => item.event.id),
  ['market', 'music', 'late'],
  'currently running and later events remain while ended events are omitted'
);
const filteredByProgramme = buildNoticeboardItems(
  data,
  'fri',
  (_ownerId, _day, event) => event.id !== 'music'
);
assert.equal(filteredByProgramme.length, 3, 'active programme filters remove hidden events');

const saturday = buildNoticeboardItems(data, 'sat');
assert.deepEqual(saturday.map((item) => [item.event.id, item.start, item.end, item.continued]), [
  ['late', 0, 120, true],
  ['talk', 60, 90, false],
], 'the selected day includes prior-day overnight events');

const density = calculateDensity(friday, '');
assert.equal(density.length, 96, 'density uses 15-minute slots for the full day');
assert.equal(density[40].count, 1, '10:00 slot includes the market');
assert.equal(density[40].level, 'low', 'a single item is low density');
assert.equal(density[41].count, 2, '10:15 slot counts both overlapping events');
assert.equal(density[41].level, 'medium', 'medium density is distinguished');
assert.equal(
  calculateDensity(filteredByProgramme)[41].count,
  1,
  'density respects active programme filters'
);
assert.equal(
  calculateDensity([...friday, ...friday.filter((item) => item.start <= 615 && item.end > 615)])[41]
    .level,
  'high',
  'four overlapping items are high density'
);
assert.equal(calculateDensity(friday, 'Ada')[40].count, 0, 'density follows the active search');
assert.equal(calculateDensity(friday, 'Ada')[88].count, 1, 'search matching applies to density across the day');
console.log('programme noticeboard core tests passed');
