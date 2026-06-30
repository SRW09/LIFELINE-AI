// LIFELINE AI - Content Script: Focus Overlay
// Vanilla JS only — handles CALM, HYPER, MONK, EMERGENCY overlays

(function () {
  'use strict';

  if (window.__lifelineOverlayLoaded) return;
  window.__lifelineOverlayLoaded = true;

  let currentOverlay = null;
  let countdownInterval = null;

  // --- Utility: Format time ---
  function formatMs(ms) {
    if (ms <= 0) return 'Overdue!';
    const totalSecs = Math.floor(ms / 1000);
    const h = Math.floor(totalSecs / 3600);
    const m = Math.floor((totalSecs % 3600) / 60);
    const s = totalSecs % 60;
    if (h > 0) return `${h}h ${m}m left`;
    if (m > 0) return `${m}m ${s}s left`;
    return `${s}s left`;
  }

  // --- Remove overlay ---
  function removeOverlay() {
    if (countdownInterval) {
      clearInterval(countdownInterval);
      countdownInterval = null;
    }
    if (currentOverlay) {
      currentOverlay.style.opacity = '0';
      currentOverlay.style.transform = currentOverlay.dataset.exitTransform || 'translateY(-100%)';
      setTimeout(() => {
        if (currentOverlay && currentOverlay.parentNode) {
          currentOverlay.parentNode.removeChild(currentOverlay);
        }
        currentOverlay = null;
      }, 300);
    }
  }

  // --- Snooze ---
  function snoozeOverlay(minutes) {
    removeOverlay();
    chrome.runtime.sendMessage({ type: 'SNOOZE_OVERLAY', minutes });
  }

  // --- CALM Overlay (top banner) ---
  function showCalmOverlay(taskTitle, timeLeft) {
    const banner = document.createElement('div');
    banner.id = '__lifeline_overlay__';
    banner.dataset.exitTransform = 'translateY(-100%)';

    Object.assign(banner.style, {
      position: 'fixed',
      top: '0',
      left: '0',
      width: '100%',
      height: '56px',
      background: 'linear-gradient(135deg, #0F0F1A 0%, #131320 100%)',
      borderBottom: '2px solid #7C3AED',
      boxShadow: '0 4px 20px rgba(124, 58, 237, 0.3)',
      zIndex: '2147483646',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: '0 20px',
      boxSizing: 'border-box',
      fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
      transform: 'translateY(-100%)',
      transition: 'transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1), opacity 0.3s ease',
      opacity: '0',
    });

    // Left: icon + task info
    const left = document.createElement('div');
    Object.assign(left.style, {
      display: 'flex',
      alignItems: 'center',
      gap: '10px',
      flex: '1',
      minWidth: '0',
    });

    const iconEl = document.createElement('span');
    iconEl.textContent = '⚡';
    Object.assign(iconEl.style, { fontSize: '18px' });

    const textContainer = document.createElement('div');
    Object.assign(textContainer.style, { minWidth: '0' });

    const label = document.createElement('div');
    label.textContent = '🎯 Stay focused:';
    Object.assign(label.style, {
      color: '#A78BFA',
      fontSize: '10px',
      textTransform: 'uppercase',
      letterSpacing: '0.08em',
      fontWeight: '600',
    });

    const taskEl = document.createElement('div');
    taskEl.textContent = taskTitle;
    Object.assign(taskEl.style, {
      color: '#ffffff',
      fontSize: '13px',
      fontWeight: '600',
      overflow: 'hidden',
      textOverflow: 'ellipsis',
      whiteSpace: 'nowrap',
      maxWidth: '300px',
    });

    textContainer.appendChild(label);
    textContainer.appendChild(taskEl);
    left.appendChild(iconEl);
    left.appendChild(textContainer);

    // Center: countdown
    const timeEl = document.createElement('div');
    Object.assign(timeEl.style, {
      color: '#10B981',
      fontSize: '12px',
      fontWeight: '700',
      padding: '0 20px',
      flexShrink: '0',
    });
    if (timeLeft !== null && timeLeft !== undefined) {
      let remaining = timeLeft;
      timeEl.textContent = formatMs(remaining);
      countdownInterval = setInterval(() => {
        remaining -= 1000;
        timeEl.textContent = formatMs(remaining);
        if (remaining <= 0) {
          timeEl.style.color = '#EF4444';
          clearInterval(countdownInterval);
        }
      }, 1000);
    }

    // Right: buttons
    const right = document.createElement('div');
    Object.assign(right.style, {
      display: 'flex',
      alignItems: 'center',
      gap: '8px',
      flexShrink: '0',
    });

    const snoozeBtn = document.createElement('button');
    snoozeBtn.textContent = 'Snooze 10m';
    styleButton(snoozeBtn, '#1E1E30', '#A78BFA', '10px');
    snoozeBtn.addEventListener('click', () => snoozeOverlay(10));

    const dismissBtn = document.createElement('button');
    dismissBtn.textContent = '✕';
    styleButton(dismissBtn, 'transparent', '#6B7280', '10px');
    dismissBtn.addEventListener('click', removeOverlay);

    right.appendChild(snoozeBtn);
    right.appendChild(dismissBtn);

    banner.appendChild(left);
    banner.appendChild(timeEl);
    banner.appendChild(right);
    document.body.appendChild(banner);
    currentOverlay = banner;

    // Animate in
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        banner.style.transform = 'translateY(0)';
        banner.style.opacity = '1';
      });
    });
  }

  // --- HYPER Overlay (centered modal, snooze-only) ---
  function showHyperOverlay(taskTitle, timeLeft) {
    const backdrop = document.createElement('div');
    backdrop.id = '__lifeline_overlay__';
    backdrop.dataset.exitTransform = 'scale(0.9)';

    Object.assign(backdrop.style, {
      position: 'fixed',
      top: '0',
      left: '0',
      width: '100%',
      height: '100%',
      background: 'rgba(12, 12, 20, 0.75)',
      backdropFilter: 'blur(4px)',
      zIndex: '2147483646',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
      opacity: '0',
      transition: 'opacity 0.3s ease',
    });

    const modal = document.createElement('div');
    Object.assign(modal.style, {
      background: 'linear-gradient(135deg, #131320 0%, #1E1E30 100%)',
      border: '2px solid #7C3AED',
      borderRadius: '16px',
      padding: '28px',
      width: '400px',
      maxWidth: '90vw',
      boxShadow: '0 0 40px rgba(124, 58, 237, 0.5), 0 20px 60px rgba(0,0,0,0.5)',
      textAlign: 'center',
      transform: 'scale(0.8)',
      transition: 'transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)',
    });

    // Icon
    const modeIcon = document.createElement('div');
    modeIcon.textContent = '⚡';
    Object.assign(modeIcon.style, {
      fontSize: '40px',
      marginBottom: '12px',
    });

    // Title
    const modeLabel = document.createElement('div');
    modeLabel.textContent = 'HYPER MODE — Stay on task!';
    Object.assign(modeLabel.style, {
      color: '#A78BFA',
      fontSize: '11px',
      fontWeight: '700',
      textTransform: 'uppercase',
      letterSpacing: '0.12em',
      marginBottom: '8px',
    });

    // Task
    const taskEl = document.createElement('div');
    taskEl.textContent = taskTitle;
    Object.assign(taskEl.style, {
      color: '#ffffff',
      fontSize: '18px',
      fontWeight: '700',
      marginBottom: '16px',
      lineHeight: '1.3',
    });

    // Countdown
    const timeEl = document.createElement('div');
    Object.assign(timeEl.style, {
      color: '#10B981',
      fontSize: '24px',
      fontWeight: '800',
      marginBottom: '24px',
      fontVariantNumeric: 'tabular-nums',
    });
    if (timeLeft !== null && timeLeft !== undefined) {
      let remaining = timeLeft;
      timeEl.textContent = formatMs(remaining);
      countdownInterval = setInterval(() => {
        remaining -= 1000;
        timeEl.textContent = formatMs(remaining);
        if (remaining <= 0) {
          timeEl.style.color = '#EF4444';
          clearInterval(countdownInterval);
        }
      }, 1000);
    } else {
      timeEl.textContent = 'Focus up!';
    }

    // Message
    const msg = document.createElement('div');
    msg.textContent = 'You\'re in HYPER mode. No distractions allowed!';
    Object.assign(msg.style, {
      color: '#6B7280',
      fontSize: '13px',
      marginBottom: '24px',
      lineHeight: '1.5',
    });

    // Snooze only
    const snoozeBtn = document.createElement('button');
    snoozeBtn.textContent = '⏱ Snooze 5 min';
    Object.assign(snoozeBtn.style, {
      background: 'linear-gradient(135deg, #7C3AED, #6D28D9)',
      color: '#ffffff',
      border: 'none',
      borderRadius: '10px',
      padding: '12px 28px',
      fontSize: '14px',
      fontWeight: '700',
      cursor: 'pointer',
      width: '100%',
      transition: 'transform 0.15s ease, box-shadow 0.15s ease',
      fontFamily: 'inherit',
      boxShadow: '0 4px 15px rgba(124, 58, 237, 0.4)',
    });
    snoozeBtn.addEventListener('mouseenter', () => {
      snoozeBtn.style.transform = 'translateY(-2px)';
      snoozeBtn.style.boxShadow = '0 8px 25px rgba(124, 58, 237, 0.5)';
    });
    snoozeBtn.addEventListener('mouseleave', () => {
      snoozeBtn.style.transform = 'translateY(0)';
      snoozeBtn.style.boxShadow = '0 4px 15px rgba(124, 58, 237, 0.4)';
    });
    snoozeBtn.addEventListener('click', () => snoozeOverlay(5));

    modal.appendChild(modeIcon);
    modal.appendChild(modeLabel);
    modal.appendChild(taskEl);
    modal.appendChild(timeEl);
    modal.appendChild(msg);
    modal.appendChild(snoozeBtn);
    backdrop.appendChild(modal);
    document.body.appendChild(backdrop);
    currentOverlay = backdrop;

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        backdrop.style.opacity = '1';
        modal.style.transform = 'scale(1)';
      });
    });
  }

  // --- MONK Overlay (full page redirect) ---
  function showMonkOverlay() {
    window.location.href = 'http://localhost:3000/focus';
  }

  // --- EMERGENCY Overlay (full screen, cannot dismiss) ---
  function showEmergencyOverlay(taskTitle, timeLeft) {
    const overlay = document.createElement('div');
    overlay.id = '__lifeline_overlay__';
    overlay.dataset.exitTransform = 'scale(1.1)';

    Object.assign(overlay.style, {
      position: 'fixed',
      top: '0',
      left: '0',
      width: '100%',
      height: '100%',
      background: '#0C0C14',
      zIndex: '2147483647',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
      opacity: '0',
      transition: 'opacity 0.3s ease',
      outline: '4px solid #EF4444',
      outlineOffset: '-4px',
      boxSizing: 'border-box',
    });

    // Pulsing border animation via JS
    let borderPhase = 0;
    const borderAnim = setInterval(() => {
      borderPhase = (borderPhase + 1) % 2;
      overlay.style.outline = borderPhase === 0 ? '4px solid #EF4444' : '4px solid #DC2626';
    }, 700);

    const card = document.createElement('div');
    Object.assign(card.style, {
      background: 'linear-gradient(135deg, #1A0000, #200000)',
      border: '2px solid #EF4444',
      borderRadius: '20px',
      padding: '48px 40px',
      maxWidth: '500px',
      width: '90vw',
      textAlign: 'center',
      boxShadow: '0 0 80px rgba(239, 68, 68, 0.4), 0 0 40px rgba(239, 68, 68, 0.2)',
      transform: 'scale(0.8)',
      transition: 'transform 0.4s cubic-bezier(0.34, 1.56, 0.64, 1)',
    });

    // Alert icon
    const alertIcon = document.createElement('div');
    alertIcon.textContent = '🚨';
    Object.assign(alertIcon.style, {
      fontSize: '56px',
      marginBottom: '16px',
      animation: 'none',
    });

    // Animate icon
    let iconScale = 1;
    setInterval(() => {
      iconScale = iconScale === 1 ? 1.1 : 1;
      alertIcon.style.transform = `scale(${iconScale})`;
      alertIcon.style.transition = 'transform 0.4s ease';
    }, 800);

    const emergencyLabel = document.createElement('div');
    emergencyLabel.textContent = '🔴 EMERGENCY MODE';
    Object.assign(emergencyLabel.style, {
      color: '#EF4444',
      fontSize: '11px',
      fontWeight: '800',
      textTransform: 'uppercase',
      letterSpacing: '0.15em',
      marginBottom: '12px',
    });

    const heading = document.createElement('div');
    heading.textContent = 'DEADLINE CRITICAL';
    Object.assign(heading.style, {
      color: '#ffffff',
      fontSize: '28px',
      fontWeight: '900',
      marginBottom: '12px',
    });

    const taskEl = document.createElement('div');
    taskEl.textContent = taskTitle;
    Object.assign(taskEl.style, {
      color: '#FCA5A5',
      fontSize: '16px',
      fontWeight: '600',
      marginBottom: '24px',
      lineHeight: '1.4',
    });

    const timeEl = document.createElement('div');
    Object.assign(timeEl.style, {
      color: '#EF4444',
      fontSize: '36px',
      fontWeight: '900',
      marginBottom: '24px',
      fontVariantNumeric: 'tabular-nums',
      textShadow: '0 0 20px rgba(239, 68, 68, 0.6)',
    });

    if (timeLeft !== null && timeLeft !== undefined) {
      let remaining = timeLeft;
      timeEl.textContent = formatMs(remaining);
      countdownInterval = setInterval(() => {
        remaining -= 1000;
        timeEl.textContent = formatMs(remaining);
        // Flash red when < 10 min
        if (remaining < 10 * 60 * 1000) {
          timeEl.style.color = remaining % 2000 < 1000 ? '#EF4444' : '#DC2626';
        }
      }, 1000);
    } else {
      timeEl.textContent = '🔴 OVERDUE';
    }

    const warning = document.createElement('div');
    warning.textContent = 'This overlay cannot be dismissed. Complete your task now!';
    Object.assign(warning.style, {
      color: '#6B7280',
      fontSize: '12px',
      lineHeight: '1.6',
    });

    card.appendChild(alertIcon);
    card.appendChild(emergencyLabel);
    card.appendChild(heading);
    card.appendChild(taskEl);
    card.appendChild(timeEl);
    card.appendChild(warning);
    overlay.appendChild(card);
    document.body.appendChild(overlay);
    currentOverlay = overlay;

    // Prevent any scrolling or interaction with page
    document.body.style.overflow = 'hidden';

    // Store border interval on overlay for cleanup
    overlay.__borderInterval = borderAnim;

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        overlay.style.opacity = '1';
        card.style.transform = 'scale(1)';
      });
    });
  }

  // --- Button style helper ---
  function styleButton(btn, bg, color, fontSize) {
    Object.assign(btn.style, {
      background: bg,
      color: color,
      border: `1px solid ${color}33`,
      borderRadius: '8px',
      padding: '6px 12px',
      fontSize: fontSize || '12px',
      fontWeight: '600',
      cursor: 'pointer',
      transition: 'transform 0.15s ease, background 0.15s ease',
      fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
      whiteSpace: 'nowrap',
    });
    btn.addEventListener('mouseenter', () => {
      btn.style.transform = 'scale(1.05)';
    });
    btn.addEventListener('mouseleave', () => {
      btn.style.transform = 'scale(1)';
    });
  }

  // --- Message Listener ---
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.type === 'SHOW_OVERLAY') {
      removeOverlay();

      const { mode, taskTitle = 'Your current task', timeLeft } = message;

      switch (mode) {
        case 'CALM':
          showCalmOverlay(taskTitle, timeLeft);
          break;
        case 'HYPER':
          showHyperOverlay(taskTitle, timeLeft);
          break;
        case 'MONK':
          showMonkOverlay();
          break;
        case 'EMERGENCY':
          showEmergencyOverlay(taskTitle, timeLeft);
          break;
        default:
          showCalmOverlay(taskTitle, timeLeft);
      }

      sendResponse({ success: true });
    }

    else if (message.type === 'REMOVE_OVERLAY') {
      // EMERGENCY mode cannot be removed
      if (currentOverlay) {
        const isEmergency = currentOverlay.querySelector('[data-emergency]') !== null;
        if (!isEmergency) {
          // Restore body scroll
          document.body.style.overflow = '';
          // Clear border interval
          if (currentOverlay.__borderInterval) {
            clearInterval(currentOverlay.__borderInterval);
          }
          removeOverlay();
        }
      }
      sendResponse({ success: true });
    }

    return true;
  });

})();
