const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
const retryableStatus = status => [408, 425, 429, 500, 502, 503, 504].includes(status);

export function createFreeWallet(auth) {
  return async data => {
    const user = auth.currentUser;
    if (!user) throw Object.assign(Error('Sign in first.'), { code: 'unauthenticated' });
    const requestId = typeof data?.id === 'string' ? data.id : null;
    const retrySafe = ['open', 'buy'].includes(data?.action) && !!requestId;
    const maxAttempts = retrySafe ? 4 : 1;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      let response;
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 15000);
      try {
        const token = await user.getIdToken(attempt > 1);
        response = await fetch('/api/wallet', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
          body: JSON.stringify(data),
          cache: 'no-store',
          signal: controller.signal
        });
      } catch (error) {
        if (attempt < maxAttempts) {
          await pause(350 * 2 ** (attempt - 1));
          continue;
        }
        throw Object.assign(Error('Connection to the Belde Supabase wallet API failed (' + (error?.name || 'NetworkError') + ': ' + String(error?.message || '') + ').'), {
          code: 'unavailable',
          details: { requestId, attempts: attempt, networkError: error?.name || 'NetworkError' }
        });
      } finally {
        clearTimeout(timeout);
      }

      let result;
      try { result = await response.json(); }
      catch {
        if (retrySafe && attempt < maxAttempts && retryableStatus(response.status)) {
          await pause(350 * 2 ** (attempt - 1));
          continue;
        }
        throw Object.assign(Error('Belde Supabase API returned a non-JSON response (HTTP ' + response.status + ').'), {
          code: 'unavailable', details: { requestId, attempts: attempt, httpStatus: response.status }
        });
      }

      if (!response.ok || result.error) {
        const error = result.error || {};
        const shouldRetry = retrySafe && attempt < maxAttempts &&
          (retryableStatus(response.status) || ['unavailable', 'aborted'].includes(error.code));
        if (shouldRetry) {
          await pause(350 * 2 ** (attempt - 1));
          continue;
        }
        throw Object.assign(Error(error.message || 'Belde wallet request failed (HTTP ' + response.status + ').'), {
          code: error.code || 'unavailable',
          details: { ...(error.details || {}), ...(retrySafe ? { requestId, attempts: attempt } : {}), httpStatus: response.status }
        });
      }
      return result;
    }
    throw Object.assign(Error('Belde wallet request failed after retries.'), {
      code: 'unavailable', details: { requestId, attempts: maxAttempts }
    });
  };
}
