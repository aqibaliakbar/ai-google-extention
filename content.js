let suggestionBox = null;
let inlineSuggestion = null;
let typingTimer = null;
let currentElement = null;
let floatingIcon = null;
let lastSuggestion = null;
let quickMenu = null;
let currentSuggestion = null;
let isProcessing = false;
let extensionActive = true;

// Check if extension is active
chrome.storage.local.get(["extensionActive"], (result) => {
  extensionActive = result.extensionActive !== false;
});

// Watch for dynamically added elements (Slack, Teams, etc.)
const observer = new MutationObserver((mutations) => {
  if (!extensionActive) return;

  mutations.forEach((mutation) => {
    mutation.addedNodes.forEach((node) => {
      if (node.nodeType === 1) {
        // Element node
        // Check if the added node or its children are editable
        const editableElements = [];

        // Check the node itself
        if (isEditableElement(node)) {
          editableElements.push(node);
        }

        // Check children
        if (node.querySelectorAll) {
          const textareas = node.querySelectorAll(
            'textarea, input[type="text"], [contenteditable="true"], [role="textbox"], .ql-editor, .cke_editable, .ck-content'
          );
          editableElements.push(...textareas);
        }

        // Add listeners to newly found editable elements
        editableElements.forEach((el) => {
          if (!el.hasAttribute("data-ai-assistant-attached")) {
            el.setAttribute("data-ai-assistant-attached", "true");
          }
        });
      }
    });
  });
});

// Start observing
observer.observe(document.body, {
  childList: true,
  subtree: true,
});

// Helper function to check if element is editable
function isEditableElement(el) {
  if (!el || !el.tagName) return false;

  return (
    el.tagName === "TEXTAREA" ||
    (el.tagName === "INPUT" &&
      (el.type === "text" || el.type === "email" || !el.type)) ||
    el.isContentEditable ||
    el.getAttribute("contenteditable") === "true" ||
    el.getAttribute("role") === "textbox" ||
    el.classList.contains("ql-editor") ||
    el.getAttribute("data-qa") === "message_input" ||
    el.classList.contains("cke_editable") ||
    el.classList.contains("ck-content")
  );
}

// Monitor text inputs and textareas
document.addEventListener("focusin", (e) => {
  if (!extensionActive) return; // Don't show if extension is disabled

  const el = e.target;

  if (isEditableElement(el)) {
    currentElement = el;
    attachTypingListener(el);
    showFloatingIcon(el);
  }
});

document.addEventListener("focusout", (e) => {
  setTimeout(() => {
    if (
      !document.activeElement ||
      (document.activeElement !== currentElement &&
        !floatingIcon?.contains(document.activeElement) &&
        !quickMenu?.contains(document.activeElement))
    ) {
      removeInlineSuggestion();
      // Don't auto-remove menu on focusout - keep it open like Grammarly
      // removeQuickMenu();
      // removeFloatingIcon();
      // currentElement = null;
    }
  }, 200);
});

function attachTypingListener(element) {
  const handler = () => {
    clearTimeout(typingTimer);
    removeInlineSuggestion();

    // REMOVED: Auto-suggestion after delay
    // User requested to remove the automatic suggestion dialog
    // that appears after typing delay
  };

  element.addEventListener("input", handler);
  element.addEventListener("keyup", handler);
}

function analyzeText(text, element) {
  // Send text to background for analysis
  try {
    chrome.runtime.sendMessage(
      {
        action: "analyzeText",
        text: text,
      },
      (response) => {
        // Handle response or error
        if (chrome.runtime.lastError) {
          console.log(
            "Message sending failed:",
            chrome.runtime.lastError.message
          );
        }
      }
    );
  } catch (error) {
    console.log("Error sending message:", error);
  }
}

// Update the existing message listener to handle all messages
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "toggleExtension") {
    extensionActive = request.active;
    if (!extensionActive) {
      // Clean up all UI elements
      removeQuickMenu();
      removeFloatingIcon();
      removeInlineSuggestion();
      removeSuggestionBox();
    }
  } else if (request.action === "showLoading") {
    // Don't show separate loading box - show in menu instead
    if (quickMenu && isProcessing) {
      // Already showing loading in menu
      return;
    }
  } else if (request.action === "showSuggestion") {
    // Show in quick menu if open, otherwise show in box
    if (quickMenu) {
      showSuggestionInMenu(request.improved);
    } else {
      showSuggestionBox(request.original, request.improved);
    }
  } else if (request.action === "showError") {
    if (quickMenu) {
      updateSuggestionArea(
        `<div style="color: #ef4444; padding: 12px; text-align: center;">${escapeHtml(
          request.message
        )}</div>`
      );
      isProcessing = false;
    } else {
      showErrorBox(request.message);
    }
  } else if (request.action === "showInlineSuggestion") {
    showInlineSuggestionBox(request.suggestion);
  }
});

function showInlineSuggestionBox(suggestion) {
  if (!currentElement) return;

  lastSuggestion = suggestion; // Store for hover display
  removeInlineSuggestion();

  inlineSuggestion = document.createElement("div");
  inlineSuggestion.className = "ai-inline-suggestion";

  // Check if it's a multi-point suggestion
  const isMultiPoint = suggestion.includes("\n") || suggestion.length > 80;

  if (isMultiPoint) {
    // Format multi-line suggestions with bullet points
    const points = suggestion
      .split(/\n|(?:\d+\.|\-)\s+/)
      .filter((s) => s.trim());
    const formattedPoints = points
      .map(
        (p) =>
          `<div class="ai-suggestion-point">• ${escapeHtml(p.trim())}</div>`
      )
      .join("");

    inlineSuggestion.innerHTML = `
      <div class="ai-inline-content ai-inline-detailed">
        <div class="ai-suggestion-header">
          <span class="ai-inline-icon">💡</span>
          <span class="ai-suggestion-title">AI Suggestions</span>
          <button class="ai-inline-close">×</button>
        </div>
        <div class="ai-suggestion-body">
          ${formattedPoints}
        </div>
        <button class="ai-inline-improve">✨ Apply Improvements</button>
      </div>
    `;
  } else {
    // Simple one-line suggestion
    inlineSuggestion.innerHTML = `
      <div class="ai-inline-content">
        <span class="ai-inline-icon">💡</span>
        <span class="ai-inline-text">${escapeHtml(suggestion)}</span>
        <button class="ai-inline-close">×</button>
      </div>
    `;
  }

  // Position near the input field
  const rect = currentElement.getBoundingClientRect();
  inlineSuggestion.style.top = `${rect.bottom + window.scrollY + 5}px`;
  inlineSuggestion.style.left = `${rect.left + window.scrollX}px`;
  inlineSuggestion.style.maxWidth = `${Math.max(rect.width, 400)}px`;

  document.body.appendChild(inlineSuggestion);

  inlineSuggestion
    .querySelector(".ai-inline-close")
    .addEventListener("click", removeInlineSuggestion);

  // Add improve button handler for detailed suggestions
  const improveBtn = inlineSuggestion.querySelector(".ai-inline-improve");
  if (improveBtn) {
    improveBtn.addEventListener("click", () => {
      const text = currentElement.value || currentElement.textContent;
      chrome.runtime.sendMessage({
        action: "analyzeText",
        text: text.trim(),
      });
      // Request full improvement via context menu action
      processTextDirectly("improveText", text.trim());
    });
  }

  // Auto-hide after 15 seconds for detailed, 10 for simple
  setTimeout(removeInlineSuggestion, isMultiPoint ? 15000 : 10000);
}

function processTextDirectly(action, text) {
  removeInlineSuggestion();
  chrome.runtime.sendMessage({
    action: "processSelectedText",
    mode: action,
    text: text,
  });
}

function removeInlineSuggestion() {
  if (inlineSuggestion) {
    inlineSuggestion.remove();
    inlineSuggestion = null;
  }
}

function showLoadingBox() {
  removeSuggestionBox();

  suggestionBox = createBox();
  suggestionBox.innerHTML = `
    <div class="ai-polish-header">
      <span class="ai-polish-title">🤖 AI Processing...</span>
    </div>
    <div class="ai-polish-content">
      <div class="ai-polish-loading">Analyzing and improving your text...</div>
    </div>
  `;

  document.body.appendChild(suggestionBox);
}

function showSuggestionBox(original, improved) {
  removeSuggestionBox();

  suggestionBox = createBox();
  suggestionBox.innerHTML = `
    <div class="ai-polish-header">
      <span class="ai-polish-title">✨ AI Suggestion</span>
      <button class="ai-polish-close">×</button>
    </div>
    <div class="ai-polish-content">
      <div class="ai-polish-section">
        <strong>Original:</strong>
        <div class="ai-polish-text">${escapeHtml(original)}</div>
      </div>
      <div class="ai-polish-section">
        <strong>Improved:</strong>
        <div class="ai-polish-text ai-polish-improved">${escapeHtml(
          improved
        )}</div>
      </div>
      <div class="ai-polish-actions">
        <button class="ai-polish-btn ai-polish-copy">📋 Copy</button>
        <button class="ai-polish-btn ai-polish-replace">✓ Replace</button>
      </div>
    </div>
  `;

  document.body.appendChild(suggestionBox);

  suggestionBox
    .querySelector(".ai-polish-close")
    .addEventListener("click", removeSuggestionBox);
  suggestionBox
    .querySelector(".ai-polish-copy")
    .addEventListener("click", () => copyToClipboard(improved));
  suggestionBox
    .querySelector(".ai-polish-replace")
    .addEventListener("click", () => {
      replaceSelectedText(improved);
      removeSuggestionBox();
    });
}

function showErrorBox(message) {
  removeSuggestionBox();

  suggestionBox = createBox();
  suggestionBox.innerHTML = `
    <div class="ai-polish-header" style="background-color: #dc3545;">
      <span class="ai-polish-title">⚠️ Error</span>
      <button class="ai-polish-close">×</button>
    </div>
    <div class="ai-polish-content">
      <div class="ai-polish-error">${escapeHtml(message)}</div>
    </div>
  `;

  document.body.appendChild(suggestionBox);
  suggestionBox
    .querySelector(".ai-polish-close")
    .addEventListener("click", removeSuggestionBox);
}

function createBox() {
  const box = document.createElement("div");
  box.className = "ai-polish-box";
  return box;
}

function removeSuggestionBox() {
  if (suggestionBox) {
    suggestionBox.remove();
    suggestionBox = null;
  }
}

function copyToClipboard(text) {
  navigator.clipboard.writeText(text).then(() => {
    const btn = suggestionBox.querySelector(".ai-polish-copy");
    btn.textContent = "✓ Copied!";
    setTimeout(() => {
      btn.textContent = "📋 Copy";
    }, 2000);
  });
}

function replaceSelectedText(newText) {
  const activeElement = document.activeElement;

  if (
    activeElement &&
    (activeElement.tagName === "TEXTAREA" || activeElement.tagName === "INPUT")
  ) {
    const start = activeElement.selectionStart;
    const end = activeElement.selectionEnd;
    const value = activeElement.value;

    activeElement.value =
      value.substring(0, start) + newText + value.substring(end);
    activeElement.setSelectionRange(start, start + newText.length);
  } else if (activeElement.isContentEditable) {
    document.execCommand("insertText", false, newText);
  }
}

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

// Floating icon functions
function showFloatingIcon(element) {
  removeFloatingIcon();

  floatingIcon = document.createElement("div");
  floatingIcon.className = "ai-floating-icon";

  const imageUrl = chrome.runtime.getURL("text-analytics.png");
  floatingIcon.innerHTML = `
    <div class="ai-icon-button" title="AI Assistant - Click to open">
      <img src="${imageUrl}" alt="AI" class="ai-icon-image">
    </div>
  `;

  document.body.appendChild(floatingIcon);
  positionFloatingIcon(element);

  // Make icon draggable
  makeDraggable(floatingIcon);

  // Show menu on hover
  floatingIcon.addEventListener("mouseenter", () => {
    showQuickMenu();
  });

  floatingIcon.addEventListener("click", () => {
    showQuickMenu();
  });

  // Reposition on scroll
  const repositionHandler = () => positionFloatingIcon(element);
  element.addEventListener("scroll", repositionHandler);
  window.addEventListener("scroll", repositionHandler);
  window.addEventListener("resize", repositionHandler);
}

function makeDraggable(element) {
  let isDragging = false;
  let startX, startY, initialX, initialY;

  element.addEventListener("mousedown", (e) => {
    // Only drag if clicking on the icon itself, not when menu is open
    if (e.target.closest(".ai-icon-button")) {
      isDragging = true;
      startX = e.clientX;
      startY = e.clientY;

      const rect = element.getBoundingClientRect();
      initialX = rect.left + window.scrollX;
      initialY = rect.top + window.scrollY;

      element.style.cursor = "grabbing";
      e.preventDefault();
    }
  });

  document.addEventListener("mousemove", (e) => {
    if (!isDragging) return;

    const deltaX = e.clientX - startX;
    const deltaY = e.clientY - startY;

    const newX = initialX + deltaX;
    const newY = initialY + deltaY;

    element.style.left = `${newX}px`;
    element.style.top = `${newY}px`;

    // Update menu position if open
    if (quickMenu) {
      positionQuickMenu();
    }
  });

  document.addEventListener("mouseup", () => {
    if (isDragging) {
      isDragging = false;
      element.style.cursor = "move";
    }
  });
}

function positionFloatingIcon(element) {
  if (!floatingIcon || !element) return;

  const rect = element.getBoundingClientRect();
  const iconWidth = 32;
  const iconHeight = 32;

  // Position icon at top-right of the input field
  let top = rect.top + window.scrollY;
  let left = rect.right + window.scrollX - iconWidth - 8;

  // Make sure icon is visible in viewport
  const viewportWidth = window.innerWidth;
  const viewportHeight = window.innerHeight;

  // Adjust if too far right
  if (left + iconWidth > viewportWidth + window.scrollX) {
    left = rect.left + window.scrollX + 8;
  }

  // Adjust if too far down
  if (top + iconHeight > viewportHeight + window.scrollY) {
    top = rect.bottom + window.scrollY - iconHeight - 8;
  }

  floatingIcon.style.top = `${top}px`;
  floatingIcon.style.left = `${left}px`;
}

function removeFloatingIcon() {
  if (floatingIcon) {
    floatingIcon.remove();
    floatingIcon = null;
  }
}

function showQuickMenu() {
  removeQuickMenu();

  if (!floatingIcon) return;

  // Mark icon as active
  const iconBtn = floatingIcon.querySelector(".ai-icon-button");
  if (iconBtn) iconBtn.classList.add("active");

  quickMenu = document.createElement("div");
  quickMenu.className = "ai-quick-menu";
  quickMenu.innerHTML = `
    <div class="ai-menu-content">
      <div class="ai-menu-header">
        <div class="ai-menu-title">AI Assistant</div>
        <button class="ai-menu-close" title="Close">✕</button>
      </div>
      <div class="ai-menu-actions">
        <button class="ai-action-btn" data-action="quickAsk">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="10"/>
            <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/>
            <line x1="12" y1="17" x2="12.01" y2="17"/>
          </svg>
          Quick Ask AI
        </button>
        <button class="ai-action-btn" data-action="improveText">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M12 20h9M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>
          </svg>
          Improve
        </button>
        <button class="ai-action-btn" data-action="fixGrammar">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polyline points="20 6 9 17 4 12"/>
          </svg>
          Fix Errors
        </button>
        <button class="ai-action-btn" data-action="makePolite">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="10"/>
            <path d="M8 14s1.5 2 4 2 4-2 4-2M9 9h.01M15 9h.01"/>
          </svg>
          Make Polite
        </button>
        <button class="ai-action-btn" data-action="makeProfessional">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <rect x="2" y="7" width="20" height="14" rx="2" ry="2"/>
            <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>
          </svg>
          Professional
        </button>
        <button class="ai-action-btn" data-action="generateReply">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
          </svg>
          Generate Reply
        </button>
      </div>
      <div class="ai-quick-ask-area" style="display: none;">
        <textarea class="ai-quick-ask-input" placeholder="Ask AI anything..."></textarea>
        <div class="ai-quick-ask-buttons">
          <button class="ai-quick-ask-send">Send</button>
          <button class="ai-quick-ask-cancel">Cancel</button>
        </div>
      </div>
      <div class="ai-suggestion-area" style="display: none;"></div>
    </div>
  `;

  document.body.appendChild(quickMenu);

  // Smart positioning after appending to get menu dimensions
  positionQuickMenu();

  // Add action button listeners
  quickMenu.querySelectorAll(".ai-action-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const action = btn.getAttribute("data-action");
      if (action === "quickAsk") {
        showQuickAskArea();
      } else {
        handleQuickAction(action);
      }
    });
  });

  // Quick Ask handlers
  const quickAskSend = quickMenu.querySelector(".ai-quick-ask-send");
  const quickAskCancel = quickMenu.querySelector(".ai-quick-ask-cancel");
  const quickAskInput = quickMenu.querySelector(".ai-quick-ask-input");

  if (quickAskSend) {
    quickAskSend.addEventListener("click", (e) => {
      e.stopPropagation(); // Prevent click-outside handler
      const question = quickAskInput.value.trim();
      if (question) {
        handleQuickAsk(question);
      }
    });
  }

  if (quickAskCancel) {
    quickAskCancel.addEventListener(
      "click",
      (e) => {
        e.stopPropagation();
        e.preventDefault();
        console.log("Cancel button clicked - hiding Quick Ask area");
        hideQuickAskArea();
      },
      true
    ); // Use capture to ensure this runs first
  }

  if (quickAskInput) {
    quickAskInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && e.ctrlKey) {
        const question = quickAskInput.value.trim();
        if (question) {
          handleQuickAsk(question);
        }
      }
    });
  }

  // Close button handler
  const closeBtn = quickMenu.querySelector(".ai-menu-close");
  if (closeBtn) {
    closeBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      isProcessing = false; // Allow closing even during processing
      removeQuickMenu();
    });
  }

  // Don't auto-close on click outside - keep it simple like Grammarly
  // setTimeout(() => {
  //   document.addEventListener("click", handleClickOutside, true);
  // }, 100);

  // Keep menu open on hover
  quickMenu.addEventListener("mouseenter", () => {
    clearTimeout(typingTimer);
  });

  quickMenu.addEventListener("mouseleave", () => {
    setTimeout(() => {
      if (
        !isProcessing &&
        !quickMenu?.matches(":hover") &&
        !floatingIcon?.matches(":hover")
      ) {
        removeQuickMenu();
      }
    }, 300);
  });

  floatingIcon.addEventListener("mouseleave", () => {
    setTimeout(() => {
      if (
        !isProcessing &&
        !quickMenu?.matches(":hover") &&
        !floatingIcon?.matches(":hover")
      ) {
        removeQuickMenu();
      }
    }, 300);
  });
}

function positionQuickMenu() {
  if (!quickMenu || !floatingIcon) return;

  const iconRect = floatingIcon.getBoundingClientRect();
  const menuRect = quickMenu.getBoundingClientRect();
  const viewportWidth = window.innerWidth;
  const viewportHeight = window.innerHeight;

  const menuWidth = menuRect.width || 320;
  const menuHeight = menuRect.height || 300;
  const gap = 8;

  let top, left;

  // Try to position below the icon first
  top = iconRect.bottom + window.scrollY + gap;

  // Position to the left of the icon (menu extends left)
  left = iconRect.right + window.scrollX - menuWidth;

  // Check if menu goes off the right edge
  if (left < window.scrollX + 10) {
    // Position to the right of icon instead
    left = iconRect.left + window.scrollX;
  }

  // Check if menu goes off the left edge
  if (left + menuWidth > viewportWidth + window.scrollX - 10) {
    left = viewportWidth + window.scrollX - menuWidth - 10;
  }

  // Check if menu goes off the bottom
  if (top + menuHeight > viewportHeight + window.scrollY - 10) {
    // Position above the icon instead
    top = iconRect.top + window.scrollY - menuHeight - gap;
  }

  // Make sure it doesn't go off the top
  if (top < window.scrollY + 10) {
    top = window.scrollY + 10;
  }

  quickMenu.style.top = `${top}px`;
  quickMenu.style.left = `${left}px`;
}

function handleClickOutside(e) {
  // Don't close menu if we're processing a Quick Ask
  if (isProcessing) {
    console.log("handleClickOutside - Ignoring click, processing in progress");
    return;
  }

  // Don't close menu if clicking cancel button or any Quick Ask button
  if (
    e.target.classList.contains("ai-quick-ask-cancel") ||
    e.target.classList.contains("ai-quick-ask-send") ||
    e.target.closest(".ai-quick-ask-buttons")
  ) {
    console.log("handleClickOutside - Ignoring click on Quick Ask button");
    return;
  }

  // Check if click is outside menu and icon
  const clickedOutside =
    quickMenu &&
    !quickMenu.contains(e.target) &&
    !floatingIcon?.contains(e.target);

  if (clickedOutside) {
    console.log("handleClickOutside - Click outside detected, removing menu");
    removeQuickMenu();
  }
}

function removeQuickMenu() {
  console.log("removeQuickMenu - Called, isProcessing:", isProcessing);

  // Don't remove menu if we're processing a Quick Ask
  if (isProcessing) {
    console.log("removeQuickMenu - Ignoring, Quick Ask in progress");
    return;
  }

  if (quickMenu) {
    console.log("removeQuickMenu - Removing menu from DOM");
    quickMenu.remove();
    quickMenu = null;
  } else {
    console.log("removeQuickMenu - quickMenu is already null");
  }

  if (floatingIcon) {
    const iconBtn = floatingIcon.querySelector(".ai-icon-button");
    if (iconBtn) iconBtn.classList.remove("active");
  }
  currentSuggestion = null;
  isProcessing = false;
}

function handleQuickAction(action) {
  if (!currentElement || isProcessing) return;

  const text = currentElement.value || currentElement.textContent || "";
  if (!text || text.length < 3) {
    updateSuggestionArea("Please type some text first...");
    return;
  }

  isProcessing = true;
  updateSuggestionArea(`
    <div style="padding: 20px; text-align: center;">
      <div class="ai-spinner" style="margin: 0 auto 12px;"></div>
      <div style="color: #a0a0a0; font-size: 13px;">Analyzing text...</div>
    </div>
  `);

  try {
    chrome.runtime.sendMessage(
      {
        action: "processSelectedText",
        mode: action,
        text: text,
      },
      (response) => {
        if (chrome.runtime.lastError) {
          console.log(
            "Message sending failed:",
            chrome.runtime.lastError.message
          );
          isProcessing = false;
        }
      }
    );
  } catch (error) {
    console.log("Error sending message:", error);
    isProcessing = false;
    updateSuggestionArea("Error: Could not connect to AI service");
  }
}

function showQuickAskArea() {
  if (!quickMenu) return;

  const quickAskArea = quickMenu.querySelector(".ai-quick-ask-area");
  const suggestionArea = quickMenu.querySelector(".ai-suggestion-area");
  const actionsArea = quickMenu.querySelector(".ai-menu-actions");

  if (quickAskArea) {
    quickAskArea.style.display = "block";
    suggestionArea.style.display = "none";
    actionsArea.style.display = "none";

    const input = quickMenu.querySelector(".ai-quick-ask-input");
    if (input) {
      input.value = "";
      input.focus();
    }
  }
}

function hideQuickAskArea() {
  console.log("hideQuickAskArea - Called");

  if (!quickMenu) {
    console.log("hideQuickAskArea - quickMenu is null, returning");
    return;
  }

  const quickAskArea = quickMenu.querySelector(".ai-quick-ask-area");
  const actionsArea = quickMenu.querySelector(".ai-menu-actions");

  if (quickAskArea && actionsArea) {
    console.log("hideQuickAskArea - Hiding Quick Ask area, showing actions");
    quickAskArea.style.display = "none";
    actionsArea.style.display = "grid";
  } else {
    console.log(
      "hideQuickAskArea - Could not find Quick Ask area or actions area"
    );
  }
}

function handleQuickAsk(question) {
  if (!question || isProcessing) return;

  console.log("Quick Ask - Question:", question);
  isProcessing = true;

  // Store reference to menu before async operation
  const menuRef = quickMenu;

  if (!menuRef) {
    console.error("Quick Ask - quickMenu is null at start");
    isProcessing = false;
    return;
  }

  // Show loading in suggestion area
  const suggestionArea = menuRef.querySelector(".ai-suggestion-area");
  if (suggestionArea) {
    suggestionArea.innerHTML = `
      <div style="padding: 20px; text-align: center;">
        <div class="ai-spinner" style="margin: 0 auto 12px;"></div>
        <div style="color: #a0a0a0; font-size: 13px;">Asking AI...</div>
      </div>
    `;
    suggestionArea.style.display = "block";
  }

  // Hide quick ask area
  const quickAskArea = menuRef.querySelector(".ai-quick-ask-area");
  if (quickAskArea) {
    quickAskArea.style.display = "none";
  }

  try {
    chrome.runtime.sendMessage(
      {
        action: "quickAsk",
        question: question,
      },
      (response) => {
        console.log("Quick Ask - Response received:", response);
        isProcessing = false;

        if (chrome.runtime.lastError) {
          console.error(
            "Quick Ask - Message sending failed:",
            chrome.runtime.lastError.message
          );
          // Use menuRef instead of quickMenu
          const suggestionArea = menuRef.querySelector(".ai-suggestion-area");
          if (suggestionArea) {
            suggestionArea.innerHTML = `<div style="color: #ff6b6b; padding: 12px;">Error: Could not connect to AI service</div>`;
            suggestionArea.style.display = "block";
          }
          return;
        }

        if (response && response.error) {
          console.error("Quick Ask - API Error:", response.error);
          // Use menuRef instead of quickMenu
          const suggestionArea = menuRef.querySelector(".ai-suggestion-area");
          if (suggestionArea) {
            suggestionArea.innerHTML = `<div style="color: #ff6b6b; padding: 12px;">Error: ${escapeHtml(
              response.error
            )}</div>`;
            suggestionArea.style.display = "block";
          }
          return;
        }

        if (response && response.answer) {
          console.log("Quick Ask - Showing answer");

          if (!menuRef || !document.body.contains(menuRef)) {
            console.error("Quick Ask - menuRef is null or removed from DOM");
            return;
          }

          // Store the answer for button handlers
          const answerText = response.answer;

          const answerHtml = `
            <div style="color: #e0e0e0; font-size: 13px; line-height: 1.6; white-space: pre-wrap; padding: 12px; background: #2d2d2d; border-radius: 6px; margin-bottom: 12px;">${escapeHtml(
              answerText
            )}</div>
            <div style="display: flex; gap: 8px; padding: 0 12px 12px;">
              <button class="ai-copy-answer" style="padding: 8px 14px; background: #3d3d3d; color: #e0e0e0; border: none; border-radius: 5px; cursor: pointer; font-size: 13px; font-weight: 500;">Copy Answer</button>
              <button class="ai-ask-another" style="padding: 8px 14px; background: #4a9eff; color: white; border: none; border-radius: 5px; cursor: pointer; font-size: 13px; font-weight: 500;">Ask Another</button>
            </div>
          `;

          // Use menuRef to update suggestion area
          const suggestionArea = menuRef.querySelector(".ai-suggestion-area");
          if (suggestionArea) {
            suggestionArea.innerHTML = answerHtml;
            suggestionArea.style.display = "block";
          }

          // Add button handlers immediately using menuRef
          const copyBtn = menuRef.querySelector(".ai-copy-answer");
          if (copyBtn) {
            copyBtn.addEventListener("click", () => {
              navigator.clipboard.writeText(answerText);
              copyBtn.textContent = "✓ Copied!";
              setTimeout(() => {
                copyBtn.textContent = "Copy Answer";
              }, 2000);
            });
          }

          const askAnotherBtn = menuRef.querySelector(".ai-ask-another");
          if (askAnotherBtn) {
            askAnotherBtn.addEventListener("click", () => {
              const suggestionArea = menuRef.querySelector(
                ".ai-suggestion-area"
              );
              if (suggestionArea) {
                suggestionArea.innerHTML = "";
                suggestionArea.style.display = "none";
              }
              const quickAskArea = menuRef.querySelector(".ai-quick-ask-area");
              if (quickAskArea) {
                quickAskArea.style.display = "block";
                const input = menuRef.querySelector(".ai-quick-ask-input");
                if (input) {
                  input.value = "";
                  input.focus();
                }
              }
            });
          }

          console.log("Quick Ask - Buttons added successfully");
        } else {
          console.error("Quick Ask - No answer in response");
          // Use menuRef instead of quickMenu
          const suggestionArea = menuRef.querySelector(".ai-suggestion-area");
          if (suggestionArea) {
            suggestionArea.innerHTML = `<div style="color: #ff6b6b; padding: 12px;">No response from AI. Please try again.</div>`;
            suggestionArea.style.display = "block";
          }
        }
      }
    );
  } catch (error) {
    console.error("Quick Ask - Exception:", error);
    isProcessing = false;
    // Use menuRef instead of quickMenu
    const suggestionArea = menuRef.querySelector(".ai-suggestion-area");
    if (suggestionArea) {
      suggestionArea.innerHTML = `<div style="color: #ff6b6b; padding: 12px;">Error: Could not connect to AI service</div>`;
      suggestionArea.style.display = "block";
    }
  }
}

function updateSuggestionArea(content) {
  if (!quickMenu) return;

  const area = quickMenu.querySelector(".ai-suggestion-area");
  if (area) {
    area.innerHTML = content;
    area.style.display = content ? "block" : "none";
  }
}

function showSuggestionInMenu(suggestion) {
  if (!quickMenu) return;

  currentSuggestion = suggestion;
  isProcessing = false;

  const content = `
    <div class="ai-suggestion-text">${escapeHtml(suggestion)}</div>
    <button class="ai-apply-btn" id="ai-replace-btn">Replace Text</button>
  `;

  updateSuggestionArea(content);

  // Add replace button listener
  const replaceBtn = quickMenu.querySelector("#ai-replace-btn");
  if (replaceBtn) {
    replaceBtn.addEventListener("click", () => {
      if (currentElement && currentSuggestion) {
        replaceTextInElement(currentElement, currentSuggestion);
        removeQuickMenu();
        removeFloatingIcon();
      }
    });
  }
}

function replaceTextInElement(element, newText) {
  if (element.tagName === "TEXTAREA" || element.tagName === "INPUT") {
    element.value = newText;
    element.focus();
    // Trigger input event so the page knows the value changed
    element.dispatchEvent(new Event("input", { bubbles: true }));
    element.dispatchEvent(new Event("change", { bubbles: true }));
  } else if (element.isContentEditable) {
    element.textContent = newText;
    element.focus();
    // Trigger input event
    element.dispatchEvent(new Event("input", { bubbles: true }));
  }
}
