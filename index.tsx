/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import { GoogleGenAI } from "@google/genai";

// Element references
const promptInput = document.getElementById('prompt-input') as HTMLTextAreaElement;
const generateBtn = document.getElementById('generate-btn') as HTMLButtonElement;
const placeholder = document.getElementById('placeholder') as HTMLElement;
const loadingIndicator = document.getElementById('loading-indicator') as HTMLElement;
const resultSection = document.getElementById('result-section') as HTMLElement;
const aspectRatioSelector = document.getElementById('aspect-ratio-selector') as HTMLElement;
const imageGrid = document.getElementById('image-grid') as HTMLElement;

// Set initial prompt from the user request
promptInput.value = 'in a white background a 3d disney pixar animation of a blonde happy girl playing videogames on a computer';

// App state
let currentAspectRatio = '1:1';

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

function showMessage(message: string, isError = false) {
    placeholder.innerHTML = `<p>${message}</p>`;
    placeholder.classList.remove('hidden');
    const pElement = placeholder.firstElementChild;
    if (pElement) {
        pElement.classList.toggle('error-message', isError);
    }
}

function setUIForLoading(isLoading: boolean) {
    generateBtn.disabled = isLoading;
    loadingIndicator.classList.toggle('hidden', !isLoading);

    if (isLoading) {
        placeholder.classList.add('hidden');
        imageGrid.classList.add('hidden');
        imageGrid.innerHTML = '';
    }
}

async function generateImage() {
  const prompt = promptInput.value.trim();
  if (!prompt) {
    showMessage('Please enter a prompt.', true);
    return;
  }

  setUIForLoading(true);

  try {
    const response = await ai.models.generateImages({
      model: 'imagen-4.0-generate-001',
      prompt: prompt,
      config: {
        numberOfImages: 4,
        outputMimeType: 'image/png',
        aspectRatio: currentAspectRatio as "1:1" | "16:9" | "9:16" | "4:3" | "3:4",
      },
    });

    if (response.generatedImages && response.generatedImages.length > 0) {
      imageGrid.innerHTML = ''; // Clear previous images
      response.generatedImages.forEach(generatedImage => {
        const base64ImageBytes = generatedImage.image.imageBytes;
        const imageUrl = `data:image/png;base64,${base64ImageBytes}`;
        
        const imageContainer = document.createElement('div');
        imageContainer.classList.add('image-container');

        const imgElement = document.createElement('img');
        imgElement.src = imageUrl;
        imgElement.alt = prompt;
        imgElement.classList.add('generated-image');

        const downloadButton = document.createElement('button');
        downloadButton.classList.add('download-btn');
        downloadButton.setAttribute('aria-label', 'Download Image');
        downloadButton.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>`;
        downloadButton.addEventListener('click', () => handleDownload(imageUrl));
        
        imageContainer.appendChild(imgElement);
        imageContainer.appendChild(downloadButton);
        imageGrid.appendChild(imageContainer);
      });
      imageGrid.classList.remove('hidden');
    } else {
        showMessage('Could not generate images. The model may have refused the prompt. Please try again with a different prompt.', true);
    }

  } catch (error) {
    console.error(error);
    const errorMessage = error instanceof Error ? error.message : String(error);
    showMessage(`An error occurred: ${errorMessage}`, true);
  } finally {
    setUIForLoading(false);
  }
}

function handleAspectRatioChange(event: Event) {
    const target = event.target as HTMLElement;
    if (target.tagName === 'BUTTON' && target.dataset.ratio) {
        // Update state
        currentAspectRatio = target.dataset.ratio;

        // Update UI
        aspectRatioSelector.querySelectorAll('.aspect-ratio-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        target.classList.add('active');

        // Update the aspect ratio of the result container
        const [width, height] = currentAspectRatio.split(':');
        resultSection.style.aspectRatio = `${width} / ${height}`;
    }
}

function handleDownload(imageUrl: string) {
    const link = document.createElement('a');
    link.href = imageUrl;
    // Create a filename from the prompt, or use a default
    const safeFilename = promptInput.value.trim().slice(0, 30).replace(/[^a-z0-9]/gi, '_').toLowerCase();
    link.download = safeFilename ? `${safeFilename}.png` : 'ai-generated-image.png';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

// Event Listeners
generateBtn.addEventListener('click', generateImage);
aspectRatioSelector.addEventListener('click', handleAspectRatioChange);

// Allow generating with Enter key (but not Shift+Enter for newlines)
promptInput.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && !event.shiftKey) {
        event.preventDefault();
        generateImage();
    }
});