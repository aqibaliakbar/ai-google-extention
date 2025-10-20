// API key is now stored in chrome.storage.local
// Users provide their own API key through the popup
let API_KEY = "";

// Load API key from storage on startup
chrome.storage.local.get(["openaiApiKey"], (result) => {
  if (result.openaiApiKey) {
    API_KEY = result.openaiApiKey;
    console.log("API key loaded from storage");
  } else {
    console.log("No API key found. Please add one in the extension popup.");
  }
});

// Create context menu when extension is installed
chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: "improveText",
    title: "✨ Improve with AI",
    contexts: ["selection"],
  });

  chrome.contextMenus.create({
    id: "makePolite",
    title: "😊 Make More Polite",
    contexts: ["selection"],
  });

  chrome.contextMenus.create({
    id: "makeProfessional",
    title: "💼 Make Professional",
    contexts: ["selection"],
  });

  chrome.contextMenus.create({
    id: "fixGrammar",
    title: "✅ Fix Errors",
    contexts: ["selection"],
  });

  chrome.contextMenus.create({
    id: "generateReply",
    title: "💬 Generate Reply",
    contexts: ["selection"],
  });
});

// Handle context menu clicks
chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.selectionText) {
    processText(info.menuItemId, info.selectionText, tab.id);
  }
});

// Handle messages from content script and popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "analyzeText") {
    analyzeTextInBackground(request.text, sender.tab.id);
    return true; // Keep channel open for async response
  } else if (request.action === "processSelectedText") {
    processText(request.mode, request.text, sender.tab.id);
    return true; // Keep channel open for async response
  } else if (request.action === "quickAsk") {
    handleQuickAsk(request.question, sendResponse);
    return true; // Keep channel open for async response
  } else if (request.action === "updateApiKey") {
    // Update API key when user saves it in popup
    API_KEY = request.apiKey;
    console.log("API key updated from popup");
    return true;
  }
  return false;
});

async function analyzeTextInBackground(text, tabId) {
  if (!API_KEY || API_KEY === "sk-proj-YOUR_API_KEY_HERE") {
    console.warn("API key not configured");
    return;
  }

  try {
    const suggestion = await getAISuggestion(API_KEY, text, "analyze");

    chrome.tabs.sendMessage(
      tabId,
      {
        action: "showInlineSuggestion",
        suggestion: suggestion,
      },
      (response) => {
        if (chrome.runtime.lastError) {
          console.log(
            "Content script not ready:",
            chrome.runtime.lastError.message
          );
        }
      }
    );
  } catch (error) {
    console.error("Analysis error:", error);
  }
}

async function processText(action, text, tabId) {
  if (!API_KEY) {
    chrome.tabs.sendMessage(
      tabId,
      {
        action: "showError",
        message:
          "⚠️ API key not configured. Please add your OpenAI API key in the extension popup.",
      },
      () => {
        if (chrome.runtime.lastError) {
          console.log(
            "Content script not ready:",
            chrome.runtime.lastError.message
          );
        }
      }
    );
    return;
  }

  chrome.tabs.sendMessage(
    tabId,
    {
      action: "showLoading",
    },
    () => {
      if (chrome.runtime.lastError) {
        console.log(
          "Content script not ready:",
          chrome.runtime.lastError.message
        );
      }
    }
  );

  try {
    const improvedText = await getAISuggestion(API_KEY, text, action);

    chrome.tabs.sendMessage(
      tabId,
      {
        action: "showSuggestion",
        original: text,
        improved: improvedText,
      },
      () => {
        if (chrome.runtime.lastError) {
          console.log(
            "Content script not ready:",
            chrome.runtime.lastError.message
          );
        }
      }
    );
  } catch (error) {
    chrome.tabs.sendMessage(
      tabId,
      {
        action: "showError",
        message: "Error: " + error.message,
      },
      () => {
        if (chrome.runtime.lastError) {
          console.log(
            "Content script not ready:",
            chrome.runtime.lastError.message
          );
        }
      }
    );
  }
}

async function getAISuggestion(apiKey, text, mode) {
  const prompts = {
    improveText:
      "Improve this text to be more polite, professional, and clear. Fix any grammar or spelling errors. Return ONLY the improved text:",
    makePolite:
      "Rewrite this text to be much more polite and courteous. Return ONLY the rewritten text:",
    makeProfessional:
      "Rewrite this text to be more professional and formal for business. Return ONLY the rewritten text:",
    fixGrammar:
      "Fix all grammar, spelling, and punctuation errors. Keep the same tone. Return ONLY the corrected text:",
    generateReply:
      "Read the following message/text and generate an appropriate, professional, and polite reply. Consider the context and tone of the original message. Return ONLY the reply text:",
    analyze: `Analyze this ${
      text.length > 100 ? "paragraph" : "sentence/text"
    } and provide specific improvement suggestions. Consider: grammar, politeness, clarity, professionalism, and tone. Give 1-3 actionable suggestions (max 50 words total):`,
  };

  const prompt = prompts[mode] || prompts.improveText;

  // For paragraph analysis, use more tokens
  const maxTokens = mode === "analyze" && text.length > 100 ? 150 : 100;

  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content:
            "You are a helpful writing assistant that analyzes and improves text quality. Provide specific, actionable feedback.",
        },
        {
          role: "user",
          content: `${prompt}\n\n"${text}"`,
        },
      ],
      temperature: 0.7,
      max_tokens: mode === "analyze" ? maxTokens : 500,
    }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error?.message || "API request failed");
  }

  const data = await response.json();
  return data.choices[0].message.content.trim();
}

async function handleQuickAsk(question, sendResponse) {
  console.log("Background - Quick Ask received:", question);

  if (!API_KEY) {
    console.error("Background - API key not configured");
    sendResponse({
      error:
        "⚠️ API key not configured. Please add your OpenAI API key in the extension popup.",
    });
    return;
  }

  try {
    console.log("Background - Sending request to OpenAI...");
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${API_KEY}`,
      },
      body: JSON.stringify({
        model: "gpt-3.5-turbo",
        messages: [
          {
            role: "system",
            content:
              "You are a helpful AI assistant. Provide clear, concise, and accurate answers to user questions.",
          },
          {
            role: "user",
            content: question,
          },
        ],
        temperature: 0.7,
        max_tokens: 500,
      }),
    });

    if (!response.ok) {
      const error = await response.json();
      console.error("Background - OpenAI API error:", error);
      throw new Error(error.error?.message || "API request failed");
    }

    const data = await response.json();
    const answer = data.choices[0].message.content.trim();

    console.log(
      "Background - Answer received:",
      answer.substring(0, 100) + "..."
    );
    sendResponse({ answer: answer });
  } catch (error) {
    console.error("Background - Quick Ask error:", error);
    sendResponse({ error: error.message });
  }
}
