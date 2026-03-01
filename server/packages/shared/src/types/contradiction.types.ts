export interface ContradictionReport {
  reportId: string;
  documentIds: string[];
  contradictions: Contradiction[];
  generatedAt: string;
  summary: string;
}

export interface Contradiction {
  contradictionId: string;
  type: 'timestamp' | 'location' | 'description' | 'identity' | 'sequence';
  severity: 'critical' | 'moderate' | 'minor';
  statement1: Statement;
  statement2: Statement;
  explanation: string;
  confidence: number;
  evidence: Evidence[];
}

export interface Statement {
  text: string;
  documentId: string;
  pageNumber: number;
  context: string;
}

export interface Evidence {
  documentId: string;
  pageNumber: number;
  excerpt: string;
  relevanceScore: number;
}
