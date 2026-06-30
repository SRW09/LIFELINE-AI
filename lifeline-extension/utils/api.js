// LIFELINE AI - Extension API Utility
// Fetch wrapper for all backend API calls

const API_URL = 'http://localhost:4000';

/**
 * Read a value from chrome.storage.sync
 */
async function getStorageValue(key) {
  return new Promise((resolve) => {
    if (typeof chrome !== 'undefined' && chrome.storage) {
      chrome.storage.sync.get([key], (result) => resolve(result[key]));
    } else {
      resolve(null);
    }
  });
}

/**
 * Make an authenticated API request to the LIFELINE backend.
 *
 * @param {string} path - API path (e.g. '/api/tasks')
 * @param {RequestInit} options - Fetch options (method, body, headers, etc.)
 * @returns {Promise<any>} Parsed JSON response
 * @throws {Error} If the response is not OK
 */
export async function apiRequest(path, options = {}) {
  const authToken = await getStorageValue('authToken');

  const headers = {
    'Content-Type': 'application/json',
    ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
    ...(options.headers || {}),
  };

  const url = `${API_URL}${path}`;

  let response;
  try {
    response = await fetch(url, {
      ...options,
      headers,
    });
  } catch (networkError) {
    throw new Error(`Network error: Could not reach ${url}. Is the backend running at ${API_URL}?`);
  }

  if (!response.ok) {
    let errorMessage = `HTTP ${response.status}`;
    try {
      const errorBody = await response.json();
      errorMessage = errorBody.message || errorBody.error || errorMessage;
    } catch {
      try {
        errorMessage = await response.text() || errorMessage;
      } catch {}
    }
    throw new Error(errorMessage);
  }

  // Handle empty responses (204 No Content, etc.)
  const contentType = response.headers.get('Content-Type') || '';
  if (response.status === 204 || !contentType.includes('application/json')) {
    return null;
  }

  return response.json();
}

/**
 * GET request shorthand
 */
export async function apiGet(path, options = {}) {
  return apiRequest(path, { ...options, method: 'GET' });
}

/**
 * POST request shorthand
 */
export async function apiPost(path, body, options = {}) {
  return apiRequest(path, {
    ...options,
    method: 'POST',
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
}

/**
 * PATCH request shorthand
 */
export async function apiPatch(path, body, options = {}) {
  return apiRequest(path, {
    ...options,
    method: 'PATCH',
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
}

/**
 * PUT request shorthand
 */
export async function apiPut(path, body, options = {}) {
  return apiRequest(path, {
    ...options,
    method: 'PUT',
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
}

/**
 * DELETE request shorthand
 */
export async function apiDelete(path, options = {}) {
  return apiRequest(path, { ...options, method: 'DELETE' });
}

// ─── Specific API calls ──────────────────────────────────────────────────────

/**
 * Authenticate user and return token
 */
export async function login(email, password) {
  const response = await fetch(`${API_URL}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  if (!response.ok) throw new Error('Authentication failed');
  return response.json();
}

/**
 * Get today's tasks
 */
export async function getTodayTasks() {
  return apiGet('/api/tasks?filter=today');
}

/**
 * Get all tasks with optional filters
 */
export async function getTasks(params = {}) {
  const query = new URLSearchParams(params).toString();
  return apiGet(`/api/tasks${query ? '?' + query : ''}`);
}

/**
 * Create a new task
 */
export async function createTask(taskData) {
  return apiPost('/api/tasks', taskData);
}

/**
 * Update a task
 */
export async function updateTask(taskId, updates) {
  return apiPatch(`/api/tasks/${taskId}`, updates);
}

/**
 * Mark task as complete
 */
export async function completeTask(taskId) {
  return apiPatch(`/api/tasks/${taskId}/complete`, {});
}

/**
 * Delete a task
 */
export async function deleteTask(taskId) {
  return apiDelete(`/api/tasks/${taskId}`);
}

/**
 * Get current user info
 */
export async function getCurrentUser() {
  return apiGet('/api/users/me');
}

/**
 * Update focus mode
 */
export async function updateMode(mode) {
  return apiPatch('/api/users/mode', { mode });
}

/**
 * Get user stats (streak, points, etc.)
 */
export async function getUserStats() {
  return apiGet('/api/users/stats');
}

/**
 * Log a distraction event
 */
export async function logDistraction(data) {
  return apiPost('/api/distractions', data);
}

export default apiRequest;
