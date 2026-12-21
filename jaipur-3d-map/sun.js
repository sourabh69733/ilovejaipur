// Where the sun is over Jaipur, worked out from the date. Good to well under a degree.
const RAD = Math.PI / 180, LAT = 26.9239 * RAD, LON = 75.8267;
const IST = 330 * 6e4; // Jaipur is UTC+5:30 all year

export function sunAt(ms) {
  const d = ms / 864e5 + 2440587.5 - 2451545;
  const g = (357.529 + 0.98560028 * d) * RAD;
  const l = (280.459 + 0.98564736 * d + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * RAD;
  const tilt = (23.439 - 0.00000036 * d) * RAD;
  const ra = Math.atan2(Math.cos(tilt) * Math.sin(l), Math.cos(l)), dec = Math.asin(Math.sin(tilt) * Math.sin(l));
  const hour = (((18.697374558 + 24.06570982441908 * d) % 24) * 15 + LON) * RAD - ra;
  const up = Math.asin(Math.sin(LAT) * Math.sin(dec) + Math.cos(LAT) * Math.cos(dec) * Math.cos(hour));
  const east = -Math.cos(dec) * Math.sin(hour), north = Math.sin(dec) * Math.cos(LAT) - Math.cos(dec) * Math.sin(LAT) * Math.cos(hour);
  return { elevation: up / RAD, azimuth: (Math.atan2(east, north) / RAD + 360) % 360 };
}

// Today's sunrise, solar noon and sunset in Jaipur, as timestamps.
export function sunTimes(ms) {
  const midnight = Math.floor((ms + IST) / 864e5) * 864e5 - IST;
  const cross = (from, to) => {
    const rising = sunAt(to).elevation > sunAt(from).elevation;
    for (let i = 0; i < 24; i++) {
      const mid = (from + to) / 2;
      if ((sunAt(mid).elevation > -0.833) === rising) to = mid; else from = mid;
    }
    return to;
  };
  const noonish = midnight + 12.4 * 36e5;
  const rise = cross(midnight, noonish), set = cross(noonish, midnight + 864e5);
  return { midnight, rise, set, noon: (rise + set) / 2 };
}

// Hours since midnight in Jaipur, with minutes as a fraction.
export const hourAt = (ms) => ((ms + IST) / 36e5) % 24;

export function clock(ms) {
  const d = new Date(ms + IST), h = d.getUTCHours();
  return `${h % 12 || 12}:${String(d.getUTCMinutes()).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`;
}
