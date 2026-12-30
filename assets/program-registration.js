/* Shared registration status values and labels for programme editors and visitor views. */
(function (root) {
  const statuses = [
    { value: 'none', key: 'registrationNone' },
    { value: 'open', key: 'registrationOpen' },
    { value: 'soldOut', key: 'registrationSoldOut' },
    { value: 'closed', key: 'registrationClosed' },
    { value: 'unknown', key: 'registrationUnknown' },
  ];
  const validValues = new Set(statuses.map((status) => status.value));
  root.BurnigatorProgramRegistration = {
    statuses,
    isValidStatus: (value) => validValues.has(value),
    statusKey: (value) =>
      statuses.find((status) => status.value === value)?.key || 'registrationUnknown',
  };
})(window);
