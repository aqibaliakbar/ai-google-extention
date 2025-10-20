# 🤖 TextCraft AI - Chrome Extension

[![Version](https://img.shields.io/badge/version-1.0.0-blue.svg)](https://github.com/aqibaliakbar/ai-google-extention)
[![License](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)
[![Chrome](https://img.shields.io/badge/chrome-extension-orange.svg)](https://www.google.com/chrome/)

A powerful Chrome extension that provides AI-powered writing assistance using OpenAI's GPT-4. Improve your writing across Gmail, Slack, Teams, Twitter, LinkedIn, and any text field on the web!

---

## ✨ Features

### 🎯 **6 Powerful AI Actions**

| Feature               | Description                          | Icon |
| --------------------- | ------------------------------------ | ---- |
| **Improve Text**      | Enhance overall quality and clarity  | 🖊️   |
| **Fix Errors**        | Grammar and spelling corrections     | ✅   |
| **Make Polite**       | Add courteous and polite language    | 😊   |
| **Make Professional** | Convert to formal business tone      | 💼   |
| **Generate Reply**    | Smart context-aware responses        | 💬   |
| **Quick Ask AI**      | Ask anything and get instant answers | 🤔   |

### 🚀 **3 Ways to Access**

1. **🖱️ Right-Click Context Menu** - Select text → Right-click → Choose action
2. **⚡ Quick Access Menu** - Click AI icon on any text field
3. **🎨 Extension Popup** - Click extension icon in toolbar

### 🌐 **Works Everywhere**

- ✉️ **Gmail** - Compose better emails
- 💬 **Slack** - Professional team communication
- 👥 **Microsoft Teams** - Clear business messages
- 🐦 **Twitter/X** - Engaging tweets
- 💼 **LinkedIn** - Professional posts and messages
- 📝 **Any Text Field** - Universal support

---

## 🔑 Quick Start

### Step 1: Install the Extension

1. **Clone or download** this repository

   ```bash
   git clone https://github.com/aqibaliakbar/ai-google-extention.git
   ```

2. **Open Chrome** and navigate to:

   ```
   chrome://extensions/
   ```

3. **Enable "Developer mode"** (toggle in top-right corner)

4. **Click "Load unpacked"** and select the extension folder

5. **Extension installed!** 🎉 You'll see the AI icon in your toolbar

### Step 2: Add Your OpenAI API Key

1. **Get your API key** from [OpenAI Platform](https://platform.openai.com/api-keys)

   - Sign in or create an account
   - Click "Create new secret key"
   - Copy your API key (starts with `sk-proj-...` or `sk-...`)

2. **Click the extension icon** in your browser toolbar

3. **Paste your API key** in the input field

4. **Click "Save API Key"**

5. **Done!** ✅ You'll see "API key saved successfully!"

### Step 3: Start Using

That's it! The extension is now ready to use. Click on any text field to see the AI icon appear!

---

## 📖 How to Use

### Method 1: Quick Access Menu (Recommended)

1. **Click on any text field** (email, message box, etc.)
2. **AI icon appears** in the bottom-right corner
3. **Click the AI icon** to open the quick menu
4. **Choose an action**:
   - 🖊️ Improve Text
   - ✅ Fix Errors
   - 😊 Make Polite
   - 💼 Make Professional
   - 💬 Generate Reply
   - 🤔 Quick Ask AI (type your question)

### Method 2: Right-Click Context Menu

1. **Select any text** on a webpage
2. **Right-click** to open context menu
3. **Choose an AI action**:
   - ✨ Improve with AI
   - 😊 Make More Polite
   - 💼 Make Professional
   - ✅ Fix Errors
   - 💬 Generate Reply

### Method 3: Extension Popup

1. **Click the extension icon** in your browser toolbar
2. **Manage your API key**
3. **Toggle extension** on/off
4. **View status** and settings

---

## 🎨 User Interface

### Quick Access Menu

```
┌─────────────────────────┐
│  🤖 TextCraft AI       │
├─────────────────────────┤
│  [🖊️ Improve Text    ]  │
│  [✅ Fix Errors      ]  │
│  [😊 Make Polite     ]  │
│  [💼 Professional    ]  │
│  [💬 Generate Reply  ]  │
├─────────────────────────┤
│  🤔 Quick Ask AI        │
│  ┌───────────────────┐  │
│  │ Type question...  │  │
│  └───────────────────┘  │
│  [Send]                 │
└─────────────────────────┘
```

### Extension Popup

```
┌─────────────────────────┐
│  🔑 OpenAI API Key      │
│  ┌─────────────┬─────┐  │
│  │ ••••••••••• │ 👁️ │  │
│  └─────────────┴─────┘  │
│  [  Save API Key  ]     │
│  ✅ API key saved!      │
├─────────────────────────┤
│  Extension Active ✅    │
│  [    Disable    ]      │
└─────────────────────────┘
```

---

## 📁 Project Structure

```
ai-google-extension/
├── manifest.json           # Extension configuration (Manifest V3)
├── background.js           # Background service worker (API calls)
├── content.js              # Content script (page interaction)
├── content.css             # Styling for UI elements
├── popup.html              # Extension popup UI
├── popup.js                # Popup functionality
├── icon16.png              # Extension icon (16x16)
├── icon48.png              # Extension icon (48x48)
├── icon128.png             # Extension icon (128x128)
├── text-analytics.png      # AI icon for quick menu
└── README.md               # This file
```

---

## 🔒 Privacy & Security

### ✅ **What We Store**

- **API Key** - Stored locally in `chrome.storage.local` (encrypted by Chrome)
- **Extension State** - Active/inactive status

### ❌ **What We DON'T Store**

- Your text or messages
- API responses
- Usage statistics
- Personal information
- Browsing history

### 🔐 **Security Features**

1. **Local Storage Only** - API key never leaves your device (except to OpenAI)
2. **Password Field** - API key hidden by default
3. **Toggle Visibility** - Show/hide API key with 👁️ button
4. **Format Validation** - Ensures valid API key format
5. **No Hardcoded Keys** - Users provide their own API keys

### 📊 **Data Flow**

```
Your Text → Extension → OpenAI API → AI Response → Your Browser
                ↓
         (Nothing stored)
```

**Your API key is only sent to OpenAI's servers. We never see or store it.**

---

## 🛠️ Development

### Updating the Extension

After making code changes:

1. Go to `chrome://extensions/`
2. Find "TextCraft AI"
3. Click the **reload icon** (🔄) on the extension card
4. Done! Changes are now live

**Note:** You only need to "Load unpacked" once. After that, just reload!

### Testing

1. **Test on different websites**:

   - Gmail, Slack, Teams, Twitter, LinkedIn
   - Any text field or contenteditable element

2. **Check console for errors**:

   - Right-click extension icon → Inspect popup
   - F12 on any webpage → Console tab

3. **Verify all features**:
   - Quick Access Menu
   - Right-click context menu
   - API key management
   - All 6 AI actions

---

## 🐛 Troubleshooting

### ❌ Extension not working?

**Solution:**

1. **Check API Key**

   - Click extension icon
   - Verify API key is saved
   - Make sure it starts with `sk-`

2. **Reload Extension**

   - Go to `chrome://extensions/`
   - Click reload icon (🔄)

3. **Check Console**

   - Right-click extension icon → Inspect popup
   - Look for error messages

4. **Verify Permissions**
   - Extension should have access to all websites

### ❌ AI icon not appearing?

**Solution:**

1. Make sure extension is **enabled**
2. Click on a text field (input, textarea, contenteditable)
3. Check if extension is active (click extension icon)
4. Try refreshing the webpage

### ❌ API Key errors?

**Common Issues:**

| Error                    | Solution                                   |
| ------------------------ | ------------------------------------------ |
| "API key not configured" | Add your API key in extension popup        |
| "Invalid API key format" | Make sure key starts with `sk-`            |
| "Rate limit exceeded"    | Wait a few minutes, or upgrade OpenAI plan |
| "Insufficient credits"   | Add credits to your OpenAI account         |

### ❌ Quick Ask not responding?

**Solution:**

1. Check your API key is valid
2. Make sure you have OpenAI credits
3. Check browser console for errors (F12)
4. Try reloading the extension

---

## 💰 Cost Information

This extension uses OpenAI's API with the following models:

| Feature            | Model         | Approximate Cost      |
| ------------------ | ------------- | --------------------- |
| Quick Ask AI       | GPT-3.5-turbo | ~$0.0001 per request  |
| All other features | GPT-4o-mini   | ~$0.00015 per request |

**Example Usage:**

- 1,000 improvements ≈ $0.15
- 1,000 Quick Ask questions ≈ $0.10
- **Very affordable for daily use!**

**Monitor your usage:**

- Check [OpenAI Usage Dashboard](https://platform.openai.com/usage)
- Set up usage limits in your OpenAI account
- Costs are charged directly to your OpenAI account

---

## 🎯 Use Cases

### 📧 **Email Writing**

- Compose professional emails in Gmail
- Fix grammar and spelling errors
- Make messages more polite and courteous

### 💬 **Team Communication**

- Clear Slack messages
- Professional Teams communication
- Quick replies to messages

### 🐦 **Social Media**

- Engaging Twitter/X posts
- Professional LinkedIn updates
- Better comment responses

### 📝 **Content Creation**

- Blog posts and articles
- Documentation
- Any web-based text editor

---

## 🤝 Contributing

Contributions are welcome! Here's how you can help:

1. **Fork the repository**
2. **Create a feature branch** (`git checkout -b feature/amazing-feature`)
3. **Commit your changes** (`git commit -m 'Add amazing feature'`)
4. **Push to the branch** (`git push origin feature/amazing-feature`)
5. **Open a Pull Request**

### Development Guidelines

- Follow existing code style
- Test on multiple websites
- Update README if needed
- Add comments for complex logic

---

## 📝 Changelog

### Version (Latest)

- ✅ **User-provided API keys** (no hardcoded keys)
- ✅ **Secure API key management** in popup
- ✅ **Password field** with toggle visibility
- ✅ **Generate Reply** feature
- ✅ **Simplified menu behavior** (stays open like Grammarly)
- ✅ **Better error messages**
---

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

## 🙏 Acknowledgments

- **OpenAI** for providing the GPT API
- **Chrome Extensions** documentation and community
- All contributors and users

---

## 📞 Support

For issues, questions, or suggestions:

1. **Check the [Troubleshooting](#-troubleshooting) section**
2. **Open an issue** on [GitHub Issues](https://github.com/aqibaliakbar/ai-google-extention/issues)
3. **Review** [OpenAI API Documentation](https://platform.openai.com/docs)

---

## ⭐ Show Your Support

If you find this extension helpful, please:

- ⭐ **Star this repository**
- 🐛 **Report bugs** you find
- 💡 **Suggest new features**
- 🤝 **Contribute** to the project

---

**Made with ❤️ by [Aqib A. Akbar](https://github.com/aqibaliakbar)**

**Happy Writing! ✨**
