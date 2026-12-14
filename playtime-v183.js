export function createPlaytimeTracker({db,ref,runTransaction,serverTimestamp,isConnected}) {
  const HEARTBEAT_MS = 30000;
  let uid = null;
  let lastAt = 0;
  let timer = null;
  let queue = Promise.resolve();

  const isVisible = () => typeof document !== 'undefined' && document.visibilityState === 'visible';
  const isOnline = () => typeof isConnected === 'function' && isConnected() === true;

  function enqueue(task) {
    queue = queue.then(task).catch(() => { lastAt = 0; });
    return queue;
  }

  async function rebase() {
    const target = uid;
    if (!target || !isOnline() || !isVisible()) return;
    await enqueue(async () => {
      if (target !== uid || !isOnline() || !isVisible()) return;
      const result = await runTransaction(ref(db, 'playtime/' + target), current => ({
        totalMs: Math.max(0, Number(current?.totalMs) || 0),
        updatedAt: serverTimestamp()
      }), {applyLocally: false});
      if (result.committed && target === uid && isOnline() && isVisible()) lastAt = performance.now();
    });
  }

  async function checkpoint(force = false) {
    const target = uid;
    if (!target || !isOnline() || (!force && !isVisible())) return;
    await enqueue(async () => {
      if (target !== uid || (!force && (!isOnline() || !isVisible()))) return;
      if (!lastAt) {
        if (force) return;
        const result = await runTransaction(ref(db, 'playtime/' + target), current => ({
          totalMs: Math.max(0, Number(current?.totalMs) || 0),
          updatedAt: serverTimestamp()
        }), {applyLocally: false});
        if (result.committed && target === uid && isOnline() && isVisible()) lastAt = performance.now();
        return;
      }
      const elapsed = Math.min(90000, Math.max(0, performance.now() - lastAt));
      if (elapsed < 1000) return;
      const result = await runTransaction(ref(db, 'playtime/' + target), current => ({
        totalMs: Math.max(0, Number(current?.totalMs) || 0) + Math.round(elapsed),
        updatedAt: serverTimestamp()
      }), {applyLocally: false});
      if (result.committed && target === uid && (force || (isOnline() && isVisible()))) lastAt = performance.now();
    });
  }

  async function pause() {
    if (!uid) return;
    if (lastAt > 0) await checkpoint(true);
    lastAt = 0;
  }

  async function resume() {
    if (uid && isOnline() && isVisible() && !lastAt) await rebase();
  }

  function onVisibilityChange() {
    if (isVisible()) void resume();
    else void pause();
  }

  function onPageHide() { void pause(); }

  async function start(nextUid) {
    await stop();
    await queue;
    uid = String(nextUid || '');
    if (!uid) return;
    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('pagehide', onPageHide);
    timer = setInterval(() => {
      if (isOnline() && isVisible()) void checkpoint(false);
    }, HEARTBEAT_MS);
    await resume();
  }

  async function stop() {
    if (timer !== null) {
      clearInterval(timer);
      timer = null;
    }
    if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVisibilityChange);
    if (typeof window !== 'undefined') window.removeEventListener('pagehide', onPageHide);
    if (uid && lastAt > 0 && isOnline()) await checkpoint(true);
    uid = null;
    lastAt = 0;
    await queue;
  }

  function connectionChanged() {
    if (!isOnline()) lastAt = 0;
    else void resume();
  }

  return {start, stop, connectionChanged};
}
