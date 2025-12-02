import * as pdfjsLib from 'pdfjs-dist';
import { ProcessedFile } from '../types';

// Initialize PDF.js worker
pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://aistudiocdn.com/pdfjs-dist@4.0.379/build/pdf.worker.mjs';

export const processFile = async (file: File): Promise<ProcessedFile> => {
  if (file.type.startsWith('image/')) {
    return processImage(file);
  } else if (file.type === 'application/pdf') {
    return processPdf(file);
  }
  throw new Error('不支持的文件类型，仅支持图片和 PDF');
};

const processImage = (file: File): Promise<ProcessedFile> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        // Create a canvas to resize and compress the image
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;
        
        // AGGRESSIVE OPTIMIZATION to fix "500 Rpc failed"
        // 600px is sufficient for structural recognition and large text.
        const MAX_DIMENSION = 600;

        if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
          if (width > height) {
            height = Math.round((height * MAX_DIMENSION) / width);
            width = MAX_DIMENSION;
          } else {
            width = Math.round((width * MAX_DIMENSION) / height);
            height = MAX_DIMENSION;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        
        if (!ctx) {
          reject(new Error("Could not get canvas context"));
          return;
        }

        // Draw image to canvas
        ctx.drawImage(img, 0, 0, width, height);
        
        // Export as JPEG with 0.3 quality (High compression)
        const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.3);
        const base64Data = compressedDataUrl.split(',')[1];
        
        resolve({
          type: 'image',
          mimeType: 'image/jpeg',
          data: base64Data,
          name: file.name
        });
      };
      
      img.onerror = () => reject(new Error("图片加载失败"));
      img.src = e.target?.result as string;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
};

const processPdf = async (file: File): Promise<ProcessedFile> => {
  try {
    const arrayBuffer = await file.arrayBuffer();
    const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
    const pdf = await loadingTask.promise;
    
    let fullText = '';
    const numPages = pdf.numPages;

    // Extract text from the first few pages (enough to get title, subject, etc.)
    const pagesToExtract = Math.min(numPages, 3);
    
    for (let i = 1; i <= pagesToExtract; i++) {
      const page = await pdf.getPage(i);
      const textContent = await page.getTextContent();
      const pageText = textContent.items.map((item: any) => item.str).join(' ');
      fullText += `--- Page ${i} ---\n${pageText}\n`;
    }

    return {
      type: 'pdf',
      mimeType: 'application/pdf',
      data: fullText, // For PDF, we pass extracted text to save context window tokens
      name: file.name,
      meta: {
        pageCount: numPages
      }
    };
  } catch (error) {
    console.error("PDF Parsing error:", error);
    throw new Error("无法读取 PDF 文件，请确保文件未加密。");
  }
};