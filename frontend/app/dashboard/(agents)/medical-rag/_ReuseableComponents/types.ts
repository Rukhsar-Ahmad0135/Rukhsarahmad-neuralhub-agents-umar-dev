export interface Document {
  id: string;
  pdfUrl: string;
  userId: string;
  originalName: string;
}

export interface ContextDoc {
  pageContent: string;
  metadata: {
    source: string;
    pdf?: unknown;
    loc?: {
      pageNumber?: number;
      lines?: { from?: number };
    };
  };
  id?: string;
}

export interface Message {
  id: string;
  content: string;
  sender: "user" | "assistant";
  timestamp: Date;
  context?: ContextDoc[];
}
