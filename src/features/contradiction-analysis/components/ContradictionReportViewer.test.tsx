import { render, screen } from '@testing-library/react';
import { expect, describe, it } from 'vitest';

import { ContradictionReportViewer } from './ContradictionReportViewer';

import type { ContradictionReport } from '../types/analysis.types';


const mockReport: ContradictionReport = {
    reportId: 'rep-001',
    documentIds: ['doc-1', 'doc-2'],
    generatedAt: new Date().toISOString(),
    contradictions: [
        {
            contradictionId: 'c1',
            severity: 'critical',
            description: 'Critical contradiction test',
            confidence: 0.95,
            evidence: [
                {
                    documentId: 'doc-1',
                    pageNumber: 1,
                    lineNumbers: [1, 2],
                    text: 'Evidence 1'
                }
            ]
        },
        {
            contradictionId: 'c2',
            severity: 'moderate',
            description: 'Moderate contradiction test',
            confidence: 0.85,
            evidence: [
                {
                    documentId: 'doc-2',
                    pageNumber: 2,
                    lineNumbers: [3, 4],
                    text: 'Evidence 2'
                }
            ]
        },
        {
            contradictionId: 'c3',
            severity: 'minor',
            description: 'Minor contradiction test',
            confidence: 0.75,
            evidence: [
                {
                    documentId: 'doc-1',
                    pageNumber: 3,
                    lineNumbers: [5, 6],
                    text: 'Evidence 3'
                }
            ]
        }
    ]
};

const emptyReport: ContradictionReport = {
    reportId: 'rep-002',
    documentIds: ['doc-1'],
    generatedAt: new Date().toISOString(),
    contradictions: []
};

describe('ContradictionReportViewer', () => {
    it('renders a message when no contradictions are present', () => {
        render(<ContradictionReportViewer report={emptyReport} />);
        expect(screen.getByText('No contradictions found in this report.')).toBeInTheDocument();
    });

    it('renders summary statistics correctly', () => {
        render(<ContradictionReportViewer report={mockReport} />);

        // Summary checks
        expect(screen.getByText('Summary Statistics')).toBeInTheDocument();
        expect(screen.getByText('Total: 3')).toBeInTheDocument();
        expect(screen.getByText('Critical: 1')).toBeInTheDocument();
        expect(screen.getByText('Moderate: 1')).toBeInTheDocument();
        expect(screen.getByText('Minor: 1')).toBeInTheDocument();
    });

    it('renders contradictions grouped by severity', () => {
        render(<ContradictionReportViewer report={mockReport} />);

        // Group headers
        expect(screen.getByText('Critical Contradictions')).toBeInTheDocument();
        expect(screen.getByText('Moderate Contradictions')).toBeInTheDocument();
        expect(screen.getByText('Minor Contradictions')).toBeInTheDocument();

        // Descriptions
        expect(screen.getByText('Critical contradiction test')).toBeInTheDocument();
        expect(screen.getByText('Moderate contradiction test')).toBeInTheDocument();
        expect(screen.getByText('Minor contradiction test')).toBeInTheDocument();
    });

    it('renders confidence scores correctly', () => {
        render(<ContradictionReportViewer report={mockReport} />);
        expect(screen.getByText('Confidence: 95%')).toBeInTheDocument();
        expect(screen.getByText('Confidence: 85%')).toBeInTheDocument();
        expect(screen.getByText('Confidence: 75%')).toBeInTheDocument();
    });
});
