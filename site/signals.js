// These requests fetch constant files. There is no write endpoint, identifier,
// query string, move data, user text or response processing.
const votes = new Set(['skies', 'hints', 'harder', 'controls']);
export function signals({request, local, doNotTrack, globalPrivacyControl}) {
  const paused = local || doNotTrack === '1' || globalPrivacyControl === true;
  let counted = false, voted = false;
  const hit = async file => {
    try {
      const reply = await request(file, {
        mode:'same-origin', credentials:'omit', redirect:'error',
        cache:'no-store', referrerPolicy:'no-referrer'
      });
      return reply.ok;
    } catch { return false; }
  };
  return {
    paused,
    move(trusted) {
      if (!trusted || paused || counted) return;
      counted = true;
      return hit('played.json');
    },
    async vote(key, trusted) {
      if (!trusted || !votes.has(key) || voted || local) return false;
      voted = true;
      const ok = await hit('vote/'+key+'.json');
      if (!ok) voted = false;
      return ok;
    }
  };
}
