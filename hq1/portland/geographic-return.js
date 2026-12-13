// Only intercept matching, same-tab trips started by the geographic preview.
(() => {
  const query = new URLSearchParams(location.search);
  const venue = query.get('return');
  if (!venue) return;
  try {
    const key = 'hq1.geographicTrip';
    const trip = JSON.parse(sessionStorage.getItem(key));
    if (trip?.venue !== venue || !['hq1-nnb-gym','hq1-northleftchef'].includes(venue)) return;
    const target = new URL('./portland/city-street-play.html', location.href);
    target.search = trip.search;
    target.searchParams.set('venue', venue === 'hq1-nnb-gym' ? 'nnb' : 'nlc');
    target.searchParams.set('exit', venue === 'hq1-nnb-gym' ? 'gym' : query.get('door') === 'studio' ? 'studio' : 'cafe');
    sessionStorage.removeItem(key);
    location.replace(target);
  } catch {
    // Storage may be unavailable. Leave normal HQ1 routing intact.
  }
})();
