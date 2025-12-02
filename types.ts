
export interface LessonPlanResponse {
  formattedContent: string;
}

export interface LoadingState {
  status: 'idle' | 'loading' | 'success' | 'error';
  message?: string;
}

export enum SectionEmoji {
  TITLE = '🍅',
  CLASS = '🏫',
  MATERIALS = '🎒',
  OBJECTIVE = '🎯',
  DIFFICULTY = '💡',
  PREP = '🛠️',
  PROCESS = '📖',
  EXTENSION = '🌈'
}

export interface ProcessedFile {
  type: 'image' | 'pdf';
  mimeType: string;
  data: string; // Base64 for image, or extracted text for PDF
  name: string;
  meta?: {
    pageCount?: number;
  };
}

export interface HistoryItem {
  id: string;
  timestamp: number;
  title: string; // Extracted from header or a preview
  headerContent: string;
  bodyContent: string;
  keywords: string;
  inputText: string;
}
