// LIFELINE AI - Content Script: Text Selection Capture
// Vanilla JS only — no dependencies

(function () {
  'use strict';

  // Prevent double-injection
  if (window.__lifelineSelectionLoaded) return;
  window.__lifelineSelectionLoaded = true;

  let captureIcon = null;
  let removeTimer = null;

  function removeIcon() {
    if (captureIcon) {
      captureIcon.style.transform = 'scale(0)';
      captureIcon.style.opacity = '0';
      setTimeout(() => {
        if (captureIcon && captureIcon.parentNode) {
          captureIcon.parentNode.removeChild(captureIcon);
        }
        captureIcon = null;
      }, 150);
    }
    if (removeTimer) {
      clearTimeout(removeTimer);
      removeTimer = null;
    }
  }

  function createIcon(x, y, selectedText) {
    removeIcon(); // remove any existing icon

    const icon = document.createElement('div');
    icon.id = '__lifeline_capture_btn__';

    // Base styles
    Object.assign(icon.style, {
      position: 'absolute',
      left: x + 'px',
      top: y + 'px',
      width: '28px',
      height: '28px',
      background: '#7C3AED',
      color: '#ffffff',
      fontSize: '13px',
      borderRadius: '50%',
      zIndex: '2147483647',
      boxShadow: '0 0 12px #7C3AED88, 0 2px 8px rgba(0,0,0,0.4)',
      cursor: 'pointer',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      userSelect: 'none',
      transition: 'transform 0.15s ease, opacity 0.15s ease, box-shadow 0.15s ease',
      transform: 'scale(0)',
      opacity: '0',
      lineHeight: '1',
    });

    icon.textContent = '⚡';
    icon.title = 'Capture task with LIFELINE AI';

    document.body.appendChild(icon);
    captureIcon = icon;

    // Animate entrance
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        icon.style.transform = 'scale(1)';
        icon.style.opacity = '1';
      });
    });

    // Hover effects
    icon.addEventListener('mouseenter', () => {
      icon.style.transform = 'scale(1.15)';
      icon.style.boxShadow = '0 0 18px #7C3AEDaa, 0 4px 12px rgba(0,0,0,0.5)';
    });

    icon.addEventListener('mouseleave', () => {
      icon.style.transform = 'scale(1)';
      icon.style.boxShadow = '0 0 12px #7C3AED88, 0 2px 8px rgba(0,0,0,0.4)';
    });

    // Click handler
    icon.addEventListener('click', (e) => {
      e.stopPropagation();
      e.preventDefault();

      // Send message to service worker
      try {
        chrome.runtime.sendMessage(
          { type: 'CAPTURE_TASK', text: selectedText },
          (response) => {
            if (chrome.runtime.lastError) {
              console.log('[LIFELINE] sendMessage error:', chrome.runtime.lastError.message);
            }
          }
        );
      } catch (err) {
        console.log('[LIFELINE] Could not send capture message:', err.message);
      }

      removeIcon();
    });

    // Auto-remove after 3000ms
    removeTimer = setTimeout(removeIcon, 3000);
  }

  // Listen for text selection
  document.addEventListener('mouseup', (e) => {
    // Don't trigger on our own icon
    if (e.target && e.target.id === '__lifeline_capture_btn__') return;

    setTimeout(() => {
      const selection = window.getSelection();
      if (!selection) return;

      const selectedText = selection.toString().trim();
      if (selectedText.length < 5) {
        removeIcon();
        return;
      }

      const range = selection.getRangeAt(0);
      const rect = range.getBoundingClientRect();

      if (rect.width === 0 && rect.height === 0) {
        removeIcon();
        return;
      }

      // Position: right edge + 8px, top of selection - 4px (account for scroll)
      const x = rect.right + window.scrollX + 8;
      const y = rect.top + window.scrollY - 4;

      createIcon(x, y, selectedText);
    }, 10);
  });

  // Remove on mousedown (clicking elsewhere)
  document.addEventListener('mousedown', (e) => {
    if (e.target && e.target.id === '__lifeline_capture_btn__') return;
    removeIcon();
  });

  // Remove on scroll
  document.addEventListener('scroll', removeIcon, { passive: true });

  // Remove on key press
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') removeIcon();
  });

})();
