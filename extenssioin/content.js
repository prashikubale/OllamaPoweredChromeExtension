// content.js - Extracts text content from web pages

// Listen for messages from popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "extractText") {
    try {
      const extractedText = extractPageContent();
      
      if (!extractedText || extractedText.trim().length === 0) {
        sendResponse({ error: "No readable content found on this page" });
        return;
      }
      
      // Limit text length to avoid API issues
      const maxLength = 10000; // Adjust based on your needs
      const truncatedText = extractedText.length > maxLength 
        ? extractedText.substring(0, maxLength) + "..."
        : extractedText;
      
      sendResponse({ 
        text: truncatedText,
        originalLength: extractedText.length,
        truncated: extractedText.length > maxLength
      });
      
    } catch (error) {
      console.error('Content extraction error:', error);
      sendResponse({ error: "Failed to extract content: " + error.message });
    }
    
    // Important: return true to indicate async response
    return true;
  }
});

function extractPageContent() {
  // Remove unwanted elements first
  const unwantedSelectors = [
    'script', 'style', 'nav', 'footer', 'aside', 
    '.sidebar', '.advertisement', '.ad', '.popup',
    '.cookie-banner', '.newsletter-signup', '.social-share',
    'iframe', 'embed', 'object'
  ];
  
  // Create a clone to avoid modifying the actual page
  const documentClone = document.cloneNode(true);
  
  unwantedSelectors.forEach(selector => {
    const elements = documentClone.querySelectorAll(selector);
    elements.forEach(el => el.remove());
  });
  
  // Try different strategies to find main content
  let mainContent = null;
  
  // Strategy 1: Look for semantic HTML5 elements
  const semanticSelectors = [
    'main',
    'article', 
    '[role="main"]',
    '.main-content',
    '.content',
    '.post-content',
    '.entry-content',
    '.article-content'
  ];
  
  for (const selector of semanticSelectors) {
    const element = documentClone.querySelector(selector);
    if (element) {
      mainContent = element;
      break;
    }
  }
  
  // Strategy 2: If no semantic element found, use body
  if (!mainContent) {
    mainContent = documentClone.body || documentClone;
  }
  
  // Strategy 3: For specific sites, try alternative selectors
  const hostname = window.location.hostname;
  if (hostname.includes('medium.com')) {
    const mediumArticle = documentClone.querySelector('article');
    if (mediumArticle) mainContent = mediumArticle;
  } else if (hostname.includes('wikipedia.org')) {
    const wikiContent = documentClone.querySelector('#mw-content-text');
    if (wikiContent) mainContent = wikiContent;
  } else if (hostname.includes('reddit.com')) {
    const redditPost = documentClone.querySelector('[data-test-id="post-content"]');
    if (redditPost) mainContent = redditPost;
  }
  
  if (!mainContent) {
    throw new Error("Could not identify main content area");
  }
  
  // Extract and clean text
  let text = mainContent.innerText || mainContent.textContent || '';
  
  // Clean up the text
  text = text
    // Remove extra whitespace
    .replace(/\s+/g, ' ')
    // Remove multiple line breaks
    .replace(/\n\s*\n\s*\n/g, '\n\n')
    // Trim
    .trim();
  
  // Additional filtering for very short or very long content
  if (text.length < 100) {
    throw new Error("Page content too short (less than 100 characters)");
  }
  
  if (text.length > 50000) {
    console.warn('Very long content detected, will be truncated');
  }
  
  return text;
}

// Also extract basic page metadata
function getPageMetadata() {
  return {
    title: document.title || '',
    url: window.location.href,
    hostname: window.location.hostname,
    language: document.documentElement.lang || 'en'
  };
}