# 📘 Ollama Summarizer Chrome Extension

**Instantly summarize any webpage using your local Ollama LLM** 🚀

Transform lengthy articles, blog posts, and web content into concise summaries with a single click. No cloud dependencies, no API keys required - everything runs locally on your machine.


## 🎯 How It Works

1. **Click** the extension icon on any webpage
2. **Press** the "Summarize" button
3. **Read** the AI-generated summary instantly

Perfect for research, news articles, documentation, and any content-heavy pages!

---

## 🛠️ Installation & Setup

### Prerequisites

- Chrome browser (v100 or higher)
- Ollama installed and running locally

### Step 1: Install Ollama

1. **Download Ollama** from [ollama.ai](https://ollama.ai)
2. **Install a model** (recommended: Mistral)
   ```bash
   ollama pull mistral
   ```
3. **Start Ollama server**
   ```bash
   ollama serve
   ```

### Step 2: Configure CORS (Important!)

To allow Chrome extension to communicate with Ollama, set the CORS environment variable:

**On Windows (PowerShell):**
```powershell
$env:OLLAMA_ORIGINS="chrome-extension://*"
ollama serve
```

**On Windows (CMD):**
```cmd
set OLLAMA_ORIGINS=chrome-extension://*
ollama serve
```

**On macOS/Linux:**
```bash
export OLLAMA_ORIGINS="chrome-extension://*"
ollama serve
```

### Step 3: Load Extension in Chrome

1. Open `chrome://extensions/` in your browser
2. Enable **Developer Mode** (toggle in top-right corner)
3. Click **Load Unpacked**
4. Select the downloaded extension folder
5. The extension icon should appear in your toolbar

---

## 📁 Project Structure

```
📂 ollama-summarizer-extension/
├── 📜 manifest.json      # Extension configuration & permissions
├── 📜 background.js      # Ollama API communication logic
├── 📜 content.js         # Webpage content extraction
├── 📜 popup.html         # Extension popup UI
├── 📜 popup.js           # User interaction & messaging
└── 📜 README.md          # This documentation
```

---

## 🔧 Usage Examples

### Basic Usage
- Open any article (e.g., Wikipedia, Medium, news sites)
- Click the extension icon
- Hit "Summarize" and wait for the AI-generated summary

### Supported Content Types
- ✅ News articles
- ✅ Blog posts
- ✅ Wikipedia pages
- ✅ Documentation
- ✅ Research papers (web versions)
- ✅ Long-form content

---

## ⚙️ Configuration

### Change Ollama Model
Edit `background.js` and modify the model parameter:
```javascript
const response = await fetch('http://localhost:11434/api/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
        model: 'your-preferred-model', // Change this
        prompt: `Summarize this text: ${text}`,
        stream: false
    })
});
```

### Adjust Summary Length
Modify the prompt in `background.js` for different summary styles:
```javascript
prompt: `Create a concise 3-sentence summary of: ${text}` // For shorter summaries
prompt: `Provide a detailed summary with key points: ${text}` // For longer summaries
```

---

## 🐛 Troubleshooting

| Issue | Solution |
|-------|----------|
| "Connection failed" error | Ensure Ollama is running on `localhost:11434` |
| No summary generated | Check if you have a model installed (`ollama list`) |
| CORS errors | Make sure you set `OLLAMA_ORIGINS` environment variable |
| Extension not loading | Verify all files are in the same folder and manifest.json is valid |

### Verify Ollama is Working
Test Ollama directly:
```bash
curl http://localhost:11434/api/generate -d '{
  "model": "mistral",
  "prompt": "Hello world",
  "stream": false
}'
```

---

## 🔒 Privacy & Security

- **🏠 Completely Local** - All processing happens on your machine
- **🚫 No Data Collection** - No user data is stored or transmitted
- **🔐 No External APIs** - No cloud services or third-party dependencies
- **🛡️ Secure** - Content stays within your browser and local Ollama instance

---

---
