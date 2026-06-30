// LIFELINE AI - Background Service Worker (MV3)
// Handles tab monitoring, distraction detection, alarms, and messaging

const DISTRACTION_SITES = [
  'youtube.com',
  'reddit.com',
  'twitter.com',
  'x.com',
  'instagram.com',
  'tiktok.com',
  'netflix.com'
];

const API_URL = 'http://localhost:4000';

// Track time spent on distraction sites
// { tabId: { url, startTime, totalTime } }
const distractionTracker = new Map();

// --- Utility: match distraction site ---
function isDistractionSite(url) {
  try {
    const hostname = new URL(url).hostname.replace('www.', '');
    return DISTRACTION_SITES.some(site => hostname === site || hostname.endsWith('.' + site));
  } catch {
    return false;
  }
}

// --- Storage Helpers ---
async function getStorage(keys) {
  return new Promise((resolve) => {
    chrome.storage.sync.get(keys, resolve);
  });
}

async function setStorage(data) {
  return new Promise((resolve) => {
    chrome.storage.sync.set(data, resolve);
  });
}

async function getSessionStorage(keys) {
  return new Promise((resolve) => {
    chrome.storage.session.get(keys, resolve);
  });
}

async function setSessionStorage(data) {
  return new Promise((resolve) => {
    chrome.storage.session.set(data, resolve);
  });
}

// --- Send message to active tab ---
async function sendToActiveTab(message) {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab?.id) {
      await chrome.tabs.sendMessage(tab.id, message);
    }
  } catch (err) {
    console.log('[LIFELINE] sendToActiveTab error:', err.message);
  }
}

// --- Send message to all tabs ---
async function sendToAllTabs(message) {
  const tabs = await chrome.tabs.query({});
  for (const tab of tabs) {
    if (tab.id) {
      chrome.tabs.sendMessage(tab.id, message).catch(() => {});
    }
  }
}

// --- Distraction Detection ---
async function handleDistractionDetected(tabId, url) {
  const { currentMode, activeTaskId } = await getStorage(['currentMode', 'activeTaskId']);

  if (!currentMode || currentMode === 'NORMAL') return;

  // Get active task info
  let taskTitle = 'Your current task';
  let timeLeft = null;
  if (activeTaskId) {
    try {
      const { authToken } = await getStorage(['authToken']);
      if (authToken) {
        const res = await fetch(`${API_URL}/api/tasks/${activeTaskId}`, {
          headers: { Authorization: `Bearer ${authToken}` }
        });
        if (res.ok) {
          const task = await res.json();
          taskTitle = task.title || taskTitle;
          if (task.deadline) {
            timeLeft = new Date(task.deadline).getTime() - Date.now();
          }
        }
      }
    } catch (e) {
      console.log('[LIFELINE] Failed to fetch task info:', e.message);
    }
  }

  const overlayPayload = {
    type: 'SHOW_OVERLAY',
    mode: currentMode,
    taskTitle,
    timeLeft,
    distractionUrl: url
  };

  // Send to the specific tab
  try {
    await chrome.tabs.sendMessage(tabId, overlayPayload);
  } catch (e) {
    console.log('[LIFELINE] Could not send to tab:', e.message);
  }

  // Fire notification
  chrome.notifications.create(`distraction_${Date.now()}`, {
    type: 'basic',
    iconUrl: 'icons/icon48.png',
    title: 'LIFELINE AI — Focus Alert',
    message: `You're on a distraction site. Mode: ${currentMode}. Get back to: ${taskTitle}`
  });
}

// --- Tab Monitoring ---
async function checkTabForDistraction(tabId, url) {
  if (!url || !isDistractionSite(url)) {
    // If we were tracking this tab on a distraction site, stop
    if (distractionTracker.has(tabId)) {
      const tracker = distractionTracker.get(tabId);
      const elapsed = Date.now() - tracker.startTime;
      tracker.totalTime = (tracker.totalTime || 0) + elapsed;
      distractionTracker.delete(tabId);
    }
    return;
  }

  const { currentMode } = await getStorage(['currentMode']);
  if (!currentMode || currentMode === 'NORMAL') return;

  const now = Date.now();

  if (!distractionTracker.has(tabId)) {
    distractionTracker.set(tabId, { url, startTime: now, totalTime: 0 });
  } else {
    const tracker = distractionTracker.get(tabId);
    const elapsed = now - tracker.startTime;
    const totalTime = (tracker.totalTime || 0) + elapsed;

    // If > 3 minutes on distraction site
    if (totalTime > 3 * 60 * 1000) {
      distractionTracker.set(tabId, { url, startTime: now, totalTime: 0 }); // reset
      await handleDistractionDetected(tabId, url);
    } else {
      distractionTracker.set(tabId, { ...tracker, totalTime, startTime: now });
    }
  }
}

// --- Tab Event Listeners ---
chrome.tabs.onActivated.addListener(async (activeInfo) => {
  try {
    const tab = await chrome.tabs.get(activeInfo.tabId);
    if (tab.url) {
      await checkTabForDistraction(activeInfo.tabId, tab.url);
    }
  } catch (e) {
    console.log('[LIFELINE] onActivated error:', e.message);
  }
});

chrome.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete' && tab.url) {
    await checkTabForDistraction(tabId, tab.url);
  }
});

chrome.tabs.onRemoved.addListener((tabId) => {
  distractionTracker.delete(tabId);
});

chrome.webNavigation.onCompleted.addListener(async (details) => {
  if (details.frameId === 0) {
    await checkTabForDistraction(details.tabId, details.url);
  }
});

// --- Idle Detection ---
chrome.idle.setDetectionInterval(300); // 5 minutes

chrome.idle.onStateChanged.addListener(async (state) => {
  if (state === 'idle') {
    const { currentMode, activeTaskId } = await getStorage(['currentMode', 'activeTaskId']);
    if (currentMode && currentMode !== 'NORMAL' && activeTaskId) {
      // User went idle during a focus session
      chrome.notifications.create(`idle_${Date.now()}`, {
        type: 'basic',
        iconUrl: 'icons/icon48.png',
        title: 'LIFELINE AI — Are you there?',
        message: "You've been idle for 5 minutes. Your focus session is still running!"
      });
    }
  }
});

// --- Alarms ---
chrome.alarms.create('pollPendingTasks', { periodInMinutes: 5 });
chrome.alarms.create('checkDistractionTime', { periodInMinutes: 1 });

chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name === 'pollPendingTasks') {
    const { authToken } = await getStorage(['authToken']);
    if (!authToken) return;

    try {
      const res = await fetch(`${API_URL}/api/tasks?filter=today&pending=true`, {
        headers: { Authorization: `Bearer ${authToken}` }
      });
      if (res.ok) {
        const tasks = await res.json();
        const overdueTask = tasks.find(t => t.deadline && new Date(t.deadline) < new Date());
        if (overdueTask) {
          chrome.notifications.create(`overdue_${overdueTask.id}`, {
            type: 'basic',
            iconUrl: 'icons/icon48.png',
            title: 'LIFELINE AI — Overdue Task!',
            message: `"${overdueTask.title}" is overdue. Get back on track!`
          });
        }
      }
    } catch (e) {
      console.log('[LIFELINE] pollPendingTasks error:', e.message);
    }
  }

  if (alarm.name === 'checkDistractionTime') {
    // Periodic re-check for currently active tab
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (tab?.url && tab?.id) {
        await checkTabForDistraction(tab.id, tab.url);
      }
    } catch (e) {
      console.log('[LIFELINE] checkDistractionTime error:', e.message);
    }
  }
});

// --- Message Handler ---
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  (async () => {
    try {
      if (message.type === 'CAPTURE_TASK') {
        // Store text in session storage
        await setSessionStorage({ pendingCapture: message.text });

        // Open popup
        await chrome.action.openPopup();
        sendResponse({ success: true });
      }

      else if (message.type === 'DISTRACTION_DETECTED') {
        const tabId = sender.tab?.id;
        const url = sender.tab?.url;
        if (tabId && url) {
          await handleDistractionDetected(tabId, url);
        }
        sendResponse({ success: true });
      }

      else if (message.type === 'SET_MODE') {
        await setStorage({ currentMode: message.mode });
        // Notify all tabs about mode change
        await sendToAllTabs({ type: 'MODE_CHANGED', mode: message.mode });
        sendResponse({ success: true });
      }

      else if (message.type === 'SET_AUTH') {
        await setStorage({
          authToken: message.authToken,
          userId: message.userId
        });
        sendResponse({ success: true });
      }

      else if (message.type === 'GET_STATE') {
        const state = await getStorage(['currentMode', 'authToken', 'userId', 'activeTaskId']);
        const session = await getSessionStorage(['pendingCapture']);
        sendResponse({ ...state, ...session });
      }

      else if (message.type === 'CLEAR_PENDING_CAPTURE') {
        await setSessionStorage({ pendingCapture: null });
        sendResponse({ success: true });
      }

      else if (message.type === 'SET_ACTIVE_TASK') {
        await setStorage({ activeTaskId: message.taskId });
        sendResponse({ success: true });
      }

      else if (message.type === 'SNOOZE_OVERLAY') {
        // Remove overlay now, re-show after snooze period
        await sendToAllTabs({ type: 'REMOVE_OVERLAY' });
        const snoozeMs = (message.minutes || 10) * 60 * 1000;
        setTimeout(async () => {
          const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
          if (tab?.id && tab?.url && isDistractionSite(tab.url)) {
            await handleDistractionDetected(tab.id, tab.url);
          }
        }, snoozeMs);
        sendResponse({ success: true });
      }

      else if (message.type === 'LOGOUT') {
        await chrome.storage.sync.clear();
        await chrome.storage.session.clear();
        sendResponse({ success: true });
      }

    } catch (err) {
      console.error('[LIFELINE] Message handler error:', err);
      sendResponse({ success: false, error: err.message });
    }
  })();

  return true; // Keep message channel open for async response
});

// --- Install / Startup ---
chrome.runtime.onInstalled.addListener(async (details) => {
  console.log('[LIFELINE] Extension installed/updated:', details.reason);

  // Set defaults
  const existing = await getStorage(['currentMode']);
  if (!existing.currentMode) {
    await setStorage({ currentMode: 'CALM' });
  }

  // Recreate alarms
  await chrome.alarms.clearAll();
  chrome.alarms.create('pollPendingTasks', { periodInMinutes: 5 });
  chrome.alarms.create('checkDistractionTime', { periodInMinutes: 1 });
});

chrome.runtime.onStartup.addListener(() => {
  console.log('[LIFELINE] Service worker started');
  chrome.alarms.create('pollPendingTasks', { periodInMinutes: 5 });
  chrome.alarms.create('checkDistractionTime', { periodInMinutes: 1 });
});

console.log('[LIFELINE] Service worker loaded');
