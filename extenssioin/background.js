// background.js - Service worker for handling Ollama API calls

// Listen for messages from popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "summarize") {
    handleSummarization(request, sendResponse);
    return true; // Important: indicates async response
  }
});

async function handleSummarization(request, sendResponse) {
  try {
    const { text, url, title } = request;
    
    if (!text || text.trim().length === 0) {
      sendResponse({ error: "No text provided for summarization" });
      return;
    }
    
    // Check if Ollama is running
    const isOllamaRunning = await checkOllamaStatus();
    if (!isOllamaRunning) {
      sendResponse({ 
        error: "Ollama is not running. Please start Ollama and try again." 
      });
      return;
    }
    
    // Get available models
    const models = await getAvailableModels();
    if (!models || models.length === 0) {
      sendResponse({ 
        error: "No models available. Please pull a model (e.g., 'ollama pull llama3.2')" 
      });
      return;
    }
    
    // Use the first available model (you can make this configurable)
    const modelName = models[0];
    console.log(`Using model: ${modelName}`);
    
    // Create summarization prompt
    const prompt = createSummarizationPrompt(text, title, url);
    
    // Call Ollama API
    const summary = await callOllamaAPI(modelName, prompt);
    
    sendResponse({ 
      success: true,
      summary: summary,
      model: modelName,
      wordCount: text.split(' ').length
    });
    
  } catch (error) {
    console.error('Summarization error:', error);
    sendResponse({ 
      error: `Summarization failed: ${error.message}` 
    });
  }
}

async function checkOllamaStatus() {
  try {
    const response = await fetch('http://localhost:11434/api/tags', {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      }
    });
    
    return response.ok;
  } catch (error) {
    console.error('Ollama status check failed:', error);
    return false;
  }
}

async function getAvailableModels() {
  try {
    const response = await fetch('http://localhost:11434/api/tags');
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
    
    const data = await response.json();
    return data.models?.map(model => model.name) || [];
    
  } catch (error) {
    console.error('Failed to get models:', error);
    return [];
  }
}

async function callOllamaAPI(model, prompt) {
  try {
    const response = await fetch('http://localhost:11434/api/generate', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: model,
        prompt: prompt,
        stream: false,
        options: {
          temperature: 0.3,
          top_p: 0.9,
          num_predict: 500
        }
      })
    });
    
    if (!response.ok) {
      if (response.status === 403) {
        throw new Error(`CORS error: Restart Ollama with 'OLLAMA_ORIGINS="chrome-extension://*" ollama serve'`);
      }
      throw new Error(`Ollama API error: ${response.status} ${response.statusText}`);
    }
    
    const data = await response.json();
    
    if (!data.response) {
      throw new Error('No response from Ollama API');
    }
    
    return data.response.trim();
    
  } catch (error) {
    console.error('Ollama API call failed:', error);
    if (error.name === 'TypeError' && error.message.includes('fetch')) {
      throw new Error('Cannot connect to Ollama. Make sure it\'s running on localhost:11434');
    }
    throw error;
  }
}

function createSummarizationPrompt(text, title, url) {
  return `Please summarize the following web page content into 3-5 clear bullet points. Focus on the main ideas and key information.

Title: ${title || 'Unknown'}
URL: ${url || 'Unknown'}

Content:
${text}

Summary (bullet points):`;
}

// Optional: Add installation/update listeners
chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === 'install') {
    console.log('Ollama Summarizer extension installed');
  } else if (details.reason === 'update') {
    console.log('Ollama Summarizer extension updated');
  }
});