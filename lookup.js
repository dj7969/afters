// Checks an unknown track against Apple's public music catalogue. Used by the game and by the GitHub robot.
const CAT_URL = t => 'https://itunes.apple.com/search?media=music&entity=song&limit=50&term=' + encodeURIComponent(t);
const CAT_GENRE = /house|dance|electronic|garage|techno|trance|disco|amapiano|african|afro/i;
const cleanTitle = s => s.replace(/\s*[([](feat|ft|with|extended|original|radio|edit|mixed|club mix)\b[^)\]]*[)\]]/gi,'').replace(/ - (single|ep|extended mix|original mix|radio edit)$/i,'').trim();
// songs = catalogue results. -> {ok:{name,by,year}} | {artist:true} when the title alone is too vague | {}
function matchSong(songs, text, q){
  const typed = words(text).replace(/ /g,''), near = (a,b) => { const n = Math.min(a.length,b.length), m = n>=9?2:n>=5?1:0; return a===b || (m>0 && digits(a)===digits(b) && dist(a,b,m)<=m); };
  if (typed.length < 2) return {};
  const found = []; let vague = false;
  for (const s of songs) {
    if (!s.trackName || !s.artistName || !s.releaseDate || /karaoke|tribute|made famous/i.test(s.artistName+' '+s.trackName+' '+(s.collectionName||''))) continue;
    const name = cleanTitle(s.trackName), k = words(name).replace(/ /g,''); if (!k) continue;
    const who = [s.artistName, ...s.artistName.split(/, | & | x /)].map(a => words(a).replace(/ /g,'')).filter(Boolean);
    const full = who.some(a => near(typed,k+a) || near(typed,k+'by'+a) || near(typed,a+k)), solo = near(typed,k);
    if (!full && !solo) continue;
    if (!CAT_GENRE.test(s.primaryGenreName||'')) continue;
    if (!full && !/ /.test(words(name))) { vague = true; continue; } // one common word proves nothing
    found.push({name, by:s.artistName, year:+s.releaseDate.slice(0,4), full});
  }
  // The same recording is often re-released, so its earliest date is the real one
  for (const f of found) f.year = Math.min(...found.filter(g => words(g.by)===words(f.by) && words(g.name)===words(f.name)).map(g => g.year));
  const ok = found.sort((a,b) => b.full-a.full).find(f => q.f({kind:'tracks', name:f.name, by:f.by, years:[f.year], tags:[]}));
  return ok ? {ok:{name:ok.name, by:ok.by, year:ok.year}} : vague ? {artist:true} : {};
}
async function lookup(q, text, ms = 4000){
  if (q.kind !== 'tracks') return {};
  const c = new AbortController(), t = setTimeout(() => c.abort(), ms);
  try { const r = await fetch(CAT_URL(text), {signal:c.signal}); if (!r.ok) return {down:true}; return matchSong((await r.json()).results||[], text, q); }
  catch(e) { return {down:true}; } finally { clearTimeout(t); }
}
const UNLISTED = 4; // tracks we didn't have score as Rare
