/* Compact, keyboard-accessible programme density ruler for the timetable. */
(function (root) {
  function create(ctx) {
    const { data, visible, jumpToTime } = ctx;
    const t = (key) => root.AppI18n.t(key);
    const make = (tag, className, text) => {
      const el = document.createElement(tag);
      if (className) el.className = className;
      if (text !== undefined) el.textContent = text;
      return el;
    };

    function render(day, host = document.getElementById('programme-density')) {
      if (!host) return;
      const items = root.BurnigatorNoticeboardCore.buildNoticeboardItems(data, day, visible);
      const slots = root.BurnigatorNoticeboardCore.calculateDensity(items);
      const hint = make('p', 'programme-density-sr-only', t('programmeDensityHint'));
      hint.id = 'programme-density-description';
      hint.dataset.i18n = 'programmeDensityHint';
      const ruler = document.createElement('button');
      ruler.type = 'button';
      ruler.className = 'programme-density-ruler';
      ruler.setAttribute('role', 'slider');
      ruler.setAttribute('aria-label', t('programmeDensity'));
      ruler.setAttribute('aria-describedby', hint.id);
      ruler.setAttribute('aria-valuemin', '0');
      ruler.setAttribute('aria-valuemax', '95');
      let selectedSlot = 0;
      const sync = () => {
        const slot = slots[selectedSlot];
        const time = String(Math.floor(slot.start / 60)).padStart(2, '0') + ':' + String(slot.start % 60).padStart(2, '0');
        const levelKey = 'density' + slot.level[0].toUpperCase() + slot.level.slice(1);
        ruler.setAttribute('aria-valuenow', String(selectedSlot));
        ruler.setAttribute(
          'aria-valuetext',
          t('densitySlotLabel')
            .replace('{time}', time)
            .replace('{level}', t(levelKey))
            .replace('{count}', String(slot.count))
        );
      };
      slots.forEach((slot) => {
        const segment = make('span', 'programme-density-segment density-' + slot.level);
        segment.setAttribute('aria-hidden', 'true');
        ruler.appendChild(segment);
      });
      sync();
      ruler.onkeydown = (event) => {
        if (event.key === 'ArrowRight' || event.key === 'ArrowUp') selectedSlot = Math.min(95, selectedSlot + 1);
        else if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') selectedSlot = Math.max(0, selectedSlot - 1);
        else if (event.key === 'Home') selectedSlot = 0;
        else if (event.key === 'End') selectedSlot = 95;
        else return;
        event.preventDefault();
        sync();
      };
      ruler.onclick = (event) => {
        if (event.detail !== 0) {
          const rect = ruler.getBoundingClientRect();
          selectedSlot = Math.max(0, Math.min(95, Math.floor(((event.clientX - rect.left) / rect.width) * 96)));
          sync();
        }
        jumpToTime(items.find((entry) => entry.start <= slots[selectedSlot].start && slots[selectedSlot].start < entry.end) ||
          items.find((entry) => entry.start >= slots[selectedSlot].start), slots[selectedSlot].start);
      };
      host.replaceChildren(hint, ruler);
    }

    return { render };
  }

  root.BurnigatorProgramDensity = { create };
})(typeof window !== 'undefined' ? window : globalThis);
