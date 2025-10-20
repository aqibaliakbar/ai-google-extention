// Popup script for AI Writing Assistant
let isActive = true;
let apiKey = "";

// Load saved state and API key
chrome.storage.local.get(["extensionActive", "openaiApiKey"], (result) => {
  isActive = result.extensionActive !== false; // Default to true
  apiKey = result.openaiApiKey || "";

  // Load API key into input if exists
  if (apiKey) {
    document.getElementById("apiKeyInput").value = apiKey;
    showStatus("API key loaded successfully", "success");
  }

  updateUI();
});

// Toggle button click
document.getElementById("toggleBtn").addEventListener("click", () => {
  isActive = !isActive;
  chrome.storage.local.set({ extensionActive: isActive });
  updateUI();

  // Notify all tabs about the state change
  chrome.tabs.query({}, (tabs) => {
    tabs.forEach((tab) => {
      chrome.tabs
        .sendMessage(tab.id, {
          action: "toggleExtension",
          active: isActive,
        })
        .catch(() => {
          // Ignore errors for tabs that don't have content script
        });
    });
  });
});

// Save API Key button click
document.getElementById("saveApiKey").addEventListener("click", () => {
  const input = document.getElementById("apiKeyInput");
  const key = input.value.trim();

  if (!key) {
    showStatus("Please enter an API key", "error");
    return;
  }

  if (!key.startsWith("sk-")) {
    showStatus("Invalid API key format. Should start with 'sk-'", "error");
    return;
  }

  // Save API key to storage
  chrome.storage.local.set({ openaiApiKey: key }, () => {
    apiKey = key;
    showStatus("✅ API key saved successfully!", "success");

    // Send message to background script to update API key
    chrome.runtime.sendMessage({
      action: "updateApiKey",
      apiKey: key,
    });
  });
});

// Toggle visibility button click
document.getElementById("toggleVisibility").addEventListener("click", () => {
  const input = document.getElementById("apiKeyInput");
  const btn = document.getElementById("toggleVisibility");

  if (input.type === "password") {
    input.type = "text";
    btn.textContent = "🙈";
  } else {
    input.type = "password";
    btn.textContent = "👁️";
  }
});

// Help link click
document.getElementById("helpLink").addEventListener("click", (e) => {
  e.preventDefault();
  chrome.tabs.create({
    url: "https://github.com/aqibaliakbar/ai-google-extention",
  });
});

// Show status message
function showStatus(message, type) {
  const statusDiv = document.getElementById("apiKeyStatus");
  statusDiv.textContent = message;
  statusDiv.className = `api-key-status ${type}`;

  // Auto-hide after 3 seconds for success messages
  if (type === "success") {
    setTimeout(() => {
      statusDiv.className = "api-key-status";
    }, 3000);
  }
}

// Update UI based on state
function updateUI() {
  const statusDot = document.getElementById("statusDot");
  const statusTitle = document.getElementById("statusTitle");
  const statusDesc = document.getElementById("statusDesc");
  const toggleBtn = document.getElementById("toggleBtn");

  if (isActive) {
    statusDot.classList.remove("inactive");
    statusTitle.textContent = "Extension Active";
    statusDesc.textContent = "Ready to assist on any text field";
    toggleBtn.textContent = "Disable";
    toggleBtn.classList.remove("inactive");
  } else {
    statusDot.classList.add("inactive");
    statusTitle.textContent = "Extension Inactive";
    statusDesc.textContent = "Click Enable to activate";
    toggleBtn.textContent = "Enable";
    toggleBtn.classList.add("inactive");
  }
}
