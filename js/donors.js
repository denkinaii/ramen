// Names on the counter and the donate button.
export function parseDonors(raw) {
  if (!Array.isArray(raw)) return [];
  return raw.slice(0, 10).map(name => (typeof name === 'string' && name.trim().slice(0, 20)) || 'someone kind');
}

export const donateLink = url =>
  typeof url === 'string' && url.startsWith('https://')
    ? {href:url, label:'Buy denki a ramen'}
    : {href:null, label:'Ramen for denki: opening soon'};
