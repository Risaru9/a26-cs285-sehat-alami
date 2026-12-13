const millisecondsPerDay = 24 * 60 * 60 * 1000;
export const minimumVisitDates = 3;

const toDateString = (value) => {
  if (value instanceof Date) {
    return value.toISOString().slice(0, 10);
  }

  return value;
};

const dayDifference = (earlierDate, laterDate) => {
  const earlier = Date.parse(`${earlierDate}T00:00:00.000Z`);
  const later = Date.parse(`${laterDate}T00:00:00.000Z`);
  return Math.round((later - earlier) / millisecondsPerDay);
};

export const calculatePatientFeatures = ({
  visitDates,
  referenceDate,
}) => {
  const normalizedReferenceDate = toDateString(referenceDate);
  const distinctVisitDates = [...new Set(
    visitDates
      .map(toDateString)
      .filter((visitDate) => visitDate <= normalizedReferenceDate)
  )].sort();

  const intervals = distinctVisitDates
    .slice(1)
    .map((visitDate, index) =>
      dayDifference(distinctVisitDates[index], visitDate)
    )
    .sort((left, right) => left - right);

  let medianVisitIntervalDays = null;
  if (intervals.length > 0) {
    const middle = Math.floor(intervals.length / 2);
    medianVisitIntervalDays = intervals.length % 2 === 0
      ? (intervals[middle - 1] + intervals[middle]) / 2
      : intervals[middle];
  }

  const lastVisitDate = distinctVisitDates.at(-1) || null;

  return {
    reference_date: normalizedReferenceDate,
    distinct_visit_count: distinctVisitDates.length,
    days_since_last_visit: lastVisitDate
      ? dayDifference(lastVisitDate, normalizedReferenceDate)
      : null,
    median_visit_interval_days: medianVisitIntervalDays,
    data_sufficient: distinctVisitDates.length >= minimumVisitDates,
  };
};
