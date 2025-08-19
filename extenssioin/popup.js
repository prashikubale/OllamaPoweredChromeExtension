// popup.js - Enhanced version with error handling and UX improvements

document.addEventListener('DOMContentLoaded', function() {
  const summarizeBtn = document.getElementById("summarizeBtn");
  const summaryDiv = document.getElementById("summary");
  const loadingDiv = document.getElementById("loading");
  
  if (!summarizeBtn || !summaryDiv) {
    console.error('Required elements not found in popup');
    return;
  }

  summarizeBtn.addEventListener("click", async () => {
    try {
      // Disable button and show loading state
      summarizeBtn.disabled = true;
      summarizeBtn.textContent = "Summarizing...";
      summaryDiv.innerHTML = "";
      
      if (loadingDiv) {
        loadingDiv.style.display = "block";
      }

      // Get active tab
      const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
      
      if (!tabs || tabs.length === 0) {
        throw new Error("No active tab found");
      }

      const activeTab = tabs[0];
      
      // Check if we can access this tab
      if (activeTab.url.startsWith('chrome://') || activeTab.url.startsWith('chrome-extension://')) {
        throw new Error("Cannot access this type of page");
      }

      // Inject content script if not already present
      try {
        await chrome.scripting.executeScript({
          target: { tabId: activeTab.id },
          files: ['content.js']
        });
      } catch (error) {
        console.warn('Content script might already be injected:', error);
      }

      // Extract text from page
      const response = await new Promise((resolve, reject) => {
        const timeout = setTimeout(() => {
          reject(new Error("Timeout: Page content extraction took too long"));
        }, 1000000); // 10 second timeout

        chrome.tabs.sendMessage(
          activeTab.id, 
          { action: "extractText" }, 
          (response) => {
            clearTimeout(timeout);
            
            if (chrome.runtime.lastError) {
              reject(new Error(chrome.runtime.lastError.message));
              return;
            }
            
            if (!response || !response.text) {
              reject(new Error("No content extracted from page"));
              return;
            }
            
            resolve(response);
          }
        );
      });

      // Send to background for summarization
      const summaryResponse = await new Promise((resolve, reject) => {
        const timeout = setTimeout(() => {
          reject(new Error("Timeout: Summarization took too long"));
        }, 30000); // 30 second timeout for AI processing

        chrome.runtime.sendMessage(
          { 
            action: "summarize", 
            text: response.text,
            url: activeTab.url,
            title: activeTab.title
          },
          (res) => {
            clearTimeout(timeout);
            
            if (chrome.runtime.lastError) {
              reject(new Error(chrome.runtime.lastError.message));
              return;
            }
            
            if (!res) {
              reject(new Error("No response from summarization service"));
              return;
            }
            
            if (res.error) {
              reject(new Error(res.error));
              return;
            }
            
            resolve(res);
          }
        );
      });

      // Display results
      if (summaryResponse.summary) {
        displaySummary(summaryResponse.summary);
      } else {
        throw new Error("No summary received");
      }

    } catch (error) {
      console.error('Summarization error:', error);
      displayError(error.message);
    } finally {
      // Reset UI state
      summarizeBtn.disabled = false;
      summarizeBtn.textContent = "Summarize Page";
      
      if (loadingDiv) {
        loadingDiv.style.display = "none";
      }
    }
  });
});

function displaySummary(summary) {
  const summaryDiv = document.getElementById("summary");
  
  // Clear previous content
  summaryDiv.innerHTML = "";
  
  // Handle both string and array formats
  if (Array.isArray(summary)) {
    const ul = document.createElement('ul');
    summary.forEach(point => {
      const li = document.createElement('li');
      li.textContent = point;
      ul.appendChild(li);
    });
    summaryDiv.appendChild(ul);
  } else {
    // Handle markdown or plain text
    const lines = summary.split('\n').filter(line => line.trim());
    lines.forEach(line => {
      const p = document.createElement('p');
      
      // Simple markdown bullet point handling
      if (line.trim().startsWith('•') || line.trim().startsWith('-') || line.trim().startsWith('*')) {
        p.style.marginLeft = '16px';
        p.textContent = line.trim();
      } else {
        p.textContent = line.trim();
      }
      
      summaryDiv.appendChild(p);
    });
  }
}

function displayError(errorMessage) {
  const summaryDiv = document.getElementById("summary");
  summaryDiv.innerHTML = `
    <div style="color: #d32f2f; padding: 12px; border: 1px solid #d32f2f; border-radius: 4px; background: #ffeaea;">
      <strong>Error:</strong> ${errorMessage}
      <br><br>
      <small>Make sure Ollama is running on localhost:11434</small>
    </div>
  `;
}