// LIFELINE AI - Chrome Storage Helpers
// Unified API for sync, local, and session storage

/**
 * Chrome Storage unified helper.
 * Default storage area is 'sync' (cross-device).
 */

// ─── Sync Storage (cross-device) ────────────────────────────────────────────
export const storage = {
  /**
   * Get one or more values from chrome.storage.sync
   * @param {string|string[]} key - Single key or array of keys
   * @returns {Promise<any>} Value (single key) or object (array of keys)
   */
  get: async (key) => {
    return new Promise((resolve, reject) => {
      if (typeof chrome === 'undefined' || !chrome.storage) {
        resolve(null);
        return;
      }
      const keys = Array.isArray(key) ? key : [key];
      chrome.storage.sync.get(keys, (result) => {
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
          return;
        }
        if (Array.isArray(key)) {
          resolve(result);
        } else {
          resolve(result[key] ?? null);
        }
      });
    });
  },

  /**
   * Set one or more values in chrome.storage.sync
   * @param {string|Object} keyOrObject - Key string (with val) or object of key/value pairs
   * @param {any} [val] - Value to set (if key is a string)
   * @returns {Promise<void>}
   */
  set: async (keyOrObject, val) => {
    return new Promise((resolve, reject) => {
      if (typeof chrome === 'undefined' || !chrome.storage) {
        resolve();
        return;
      }
      const data = typeof keyOrObject === 'string'
        ? { [keyOrObject]: val }
        : keyOrObject;
      chrome.storage.sync.set(data, () => {
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
          return;
        }
        resolve();
      });
    });
  },

  /**
   * Remove one or more keys from chrome.storage.sync
   * @param {string|string[]} keys
   * @returns {Promise<void>}
   */
  remove: async (keys) => {
    return new Promise((resolve, reject) => {
      if (typeof chrome === 'undefined' || !chrome.storage) {
        resolve();
        return;
      }
      chrome.storage.sync.remove(keys, () => {
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
          return;
        }
        resolve();
      });
    });
  },

  /**
   * Clear all values from chrome.storage.sync
   * @returns {Promise<void>}
   */
  clear: async () => {
    return new Promise((resolve, reject) => {
      if (typeof chrome === 'undefined' || !chrome.storage) {
        resolve();
        return;
      }
      chrome.storage.sync.clear(() => {
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
          return;
        }
        resolve();
      });
    });
  },

  /**
   * Get all keys and values from chrome.storage.sync
   * @returns {Promise<Object>}
   */
  getAll: async () => {
    return new Promise((resolve, reject) => {
      if (typeof chrome === 'undefined' || !chrome.storage) {
        resolve({});
        return;
      }
      chrome.storage.sync.get(null, (result) => {
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
          return;
        }
        resolve(result);
      });
    });
  },
};

// ─── Local Storage (device-only, larger quota) ───────────────────────────────
export const localStore = {
  get: async (key) => {
    return new Promise((resolve, reject) => {
      if (typeof chrome === 'undefined' || !chrome.storage) {
        resolve(null);
        return;
      }
      const keys = Array.isArray(key) ? key : [key];
      chrome.storage.local.get(keys, (result) => {
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
          return;
        }
        resolve(Array.isArray(key) ? result : result[key] ?? null);
      });
    });
  },

  set: async (keyOrObject, val) => {
    return new Promise((resolve, reject) => {
      if (typeof chrome === 'undefined' || !chrome.storage) {
        resolve();
        return;
      }
      const data = typeof keyOrObject === 'string'
        ? { [keyOrObject]: val }
        : keyOrObject;
      chrome.storage.local.set(data, () => {
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
          return;
        }
        resolve();
      });
    });
  },

  remove: async (keys) => {
    return new Promise((resolve, reject) => {
      if (typeof chrome === 'undefined' || !chrome.storage) {
        resolve();
        return;
      }
      chrome.storage.local.remove(keys, () => {
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
          return;
        }
        resolve();
      });
    });
  },

  clear: async () => {
    return new Promise((resolve, reject) => {
      if (typeof chrome === 'undefined' || !chrome.storage) {
        resolve();
        return;
      }
      chrome.storage.local.clear(() => {
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
          return;
        }
        resolve();
      });
    });
  },
};

// ─── Session Storage (cleared on browser restart) ────────────────────────────
export const sessionStore = {
  get: async (key) => {
    return new Promise((resolve, reject) => {
      if (typeof chrome === 'undefined' || !chrome.storage || !chrome.storage.session) {
        resolve(null);
        return;
      }
      const keys = Array.isArray(key) ? key : [key];
      chrome.storage.session.get(keys, (result) => {
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
          return;
        }
        resolve(Array.isArray(key) ? result : result[key] ?? null);
      });
    });
  },

  set: async (keyOrObject, val) => {
    return new Promise((resolve, reject) => {
      if (typeof chrome === 'undefined' || !chrome.storage || !chrome.storage.session) {
        resolve();
        return;
      }
      const data = typeof keyOrObject === 'string'
        ? { [keyOrObject]: val }
        : keyOrObject;
      chrome.storage.session.set(data, () => {
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
          return;
        }
        resolve();
      });
    });
  },

  remove: async (keys) => {
    return new Promise((resolve, reject) => {
      if (typeof chrome === 'undefined' || !chrome.storage || !chrome.storage.session) {
        resolve();
        return;
      }
      chrome.storage.session.remove(keys, () => {
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
          return;
        }
        resolve();
      });
    });
  },

  clear: async () => {
    return new Promise((resolve, reject) => {
      if (typeof chrome === 'undefined' || !chrome.storage || !chrome.storage.session) {
        resolve();
        return;
      }
      chrome.storage.session.clear(() => {
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
          return;
        }
        resolve();
      });
    });
  },
};

// ─── Typed convenience getters/setters for known keys ────────────────────────

/**
 * Get the stored auth token
 */
export async function getAuthToken() {
  return storage.get('authToken');
}

/**
 * Set the auth token
 */
export async function setAuthToken(token) {
  return storage.set('authToken', token);
}

/**
 * Get the current focus mode
 */
export async function getCurrentMode() {
  return storage.get('currentMode') || 'CALM';
}

/**
 * Set the current focus mode
 */
export async function setCurrentMode(mode) {
  return storage.set('currentMode', mode);
}

/**
 * Get the active task ID
 */
export async function getActiveTaskId() {
  return storage.get('activeTaskId');
}

/**
 * Set the active task ID
 */
export async function setActiveTaskId(taskId) {
  return storage.set('activeTaskId', taskId);
}

/**
 * Get the stored user ID
 */
export async function getUserId() {
  return storage.get('userId');
}

/**
 * Get the pending capture text (from session storage)
 */
export async function getPendingCapture() {
  return sessionStore.get('pendingCapture');
}

/**
 * Set the pending capture text (in session storage)
 */
export async function setPendingCapture(text) {
  return sessionStore.set('pendingCapture', text);
}

/**
 * Clear the pending capture text
 */
export async function clearPendingCapture() {
  return sessionStore.set('pendingCapture', null);
}

/**
 * Clear all auth-related data (logout)
 */
export async function clearAuthData() {
  await storage.clear();
  await sessionStore.clear();
}

export default storage;
