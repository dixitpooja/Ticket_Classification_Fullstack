// Keep all backend requests here, separate from React components.
const API_BASE = '/api';

async function request(path, options = {}) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);
  try {
    const response = await fetch(API_BASE + path, {
      ...options,
      signal: controller.signal,
    });
    let data;
    try {
      data = await response.json();
    } catch {
      throw new Error('The API did not return JSON. Check that FastAPI is running on port 8000.');
    }
    if (!response.ok) {
      const detail = data?.detail;
      throw new Error(typeof detail === 'string' ? detail :
        Array.isArray(detail) ? detail.map(item => item.msg).join('; ') :
        'API request failed (HTTP ' + response.status + ').');
    }
    return data;
  } catch (error) {
    if (error.name === 'AbortError') {
      throw new Error('The API request timed out. Check the backend and try again.');
    }
    if (error instanceof TypeError) {
      throw new Error('Cannot reach the API. Start FastAPI and try again.');
    }
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

export async function checkHealth() {
  const data = await request('/health');
  if (data.status !== 'ok') throw new Error('The backend is not ready.');
  return data;
}

export async function classifyTicket(subject, description) {
  const data = await request('/predict', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ subject, description }),
  });
  if (typeof data.category !== 'string' || typeof data.score !== 'number' ||
      !Number.isFinite(data.score) || data.score < 0 || data.score > 1.0001) {
    throw new Error('Unexpected prediction format from the backend.');
  }
  return data;
}
