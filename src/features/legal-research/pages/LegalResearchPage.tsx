import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import Collapse from '@mui/material/Collapse';
import Pagination from '@mui/material/Pagination';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import React, { useState, useMemo, useEffect } from 'react';

import { AdvancedFilters } from '../components/AdvancedFilters';
import { ExportResultsPanel } from '../components/ExportResultsPanel';
import { ResultsList } from '../components/ResultsList';
import { SearchBar } from '../components/SearchBar';
import { MOCK_LEGAL_CASES } from '../data/mockCases';

import type { AdvancedSearchFilters, LegalCase } from '../types';

const initialFilters: AdvancedSearchFilters = {
  court: 'All Courts',
  dateRange: { from: null, to: null },
  sections: [],
  caseTypes: [],
  relevanceThreshold: 50,
};

const LegalResearchPage = (): JSX.Element => {
  const [query, setQuery] = useState('');
  const [activeQuery, setActiveQuery] = useState('');
  const [advancedEnabled, setAdvancedEnabled] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [filters, setFilters] = useState<AdvancedSearchFilters>(initialFilters);
  const [page, setPage] = useState(1);
  const [selectedResults, setSelectedResults] = useState<string[]>([]);
  const [isExporting, setIsExporting] = useState(false);
  const ITEMS_PER_PAGE = 5;

  // Reset to first page whenever search criteria or filters change
  useEffect(() => {
    setPage(1);
    setSelectedResults([]); // Clear selections on new search criteria
  }, [activeQuery, filters, advancedEnabled]);

  const filteredResults = useMemo(() => {
    if (!hasSearched) return [];

    let results = [...MOCK_LEGAL_CASES];

    // 1. Query match
    if (activeQuery.trim()) {
      const q = activeQuery.toLowerCase();
      results = results.filter(c =>
        c.caseName.toLowerCase().includes(q) ||
        c.summary.toLowerCase().includes(q) ||
        c.fullText.toLowerCase().includes(q)
      );
    }

    // 2. Court filter
    if (filters.court && filters.court !== 'All Courts') {
      results = results.filter(c => c.court === filters.court);
    }

    // 3. Date range filter
    if (filters.dateRange.from) {
      const fromDate = new Date(filters.dateRange.from).getTime();
      results = results.filter(c => new Date(c.date).getTime() >= fromDate);
    }
    if (filters.dateRange.to) {
      const toDate = new Date(filters.dateRange.to).getTime();
      results = results.filter(c => new Date(c.date).getTime() <= toDate);
    }

    // 4. Sections filter (any intersection)
    if (filters.sections.length > 0) {
      results = results.filter(c =>
        c.sections.some(sec => filters.sections.includes(sec))
      );
    }

    // 5. Case type filter (exact match if multiple selected, matches if included)
    if (filters.caseTypes.length > 0) {
      results = results.filter(c => filters.caseTypes.includes(c.caseType));
    }

    // 6. Relevance Threshold
    results = results.filter(c => c.relevanceScore >= filters.relevanceThreshold);

    // Default sort: Relevance score descending
    results.sort((a, b) => b.relevanceScore - a.relevanceScore);

    return results;
  }, [hasSearched, activeQuery, filters]);

  const totalPages = Math.ceil(filteredResults.length / ITEMS_PER_PAGE);
  const paginatedResults = filteredResults.slice(
    (page - 1) * ITEMS_PER_PAGE,
    page * ITEMS_PER_PAGE
  );

  const handleSearch = () => {
    if (query.trim() || advancedEnabled) {
      setHasSearched(true);
      setActiveQuery(query);
      setPage(1); // Reset to first page on new search
    }
  };

  const handlePageChange = (_: React.ChangeEvent<unknown>, value: number) => {
    setPage(value);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleSelection = (id: string) => {
    setSelectedResults(prev =>
      prev.includes(id) ? prev.filter(selectedId => selectedId !== id) : [...prev, id]
    );
  };

  const handleToggleAll = () => {
    if (selectedResults.length === filteredResults.length) {
      setSelectedResults([]);
    } else {
      setSelectedResults(filteredResults.map(r => r.id));
    }
  };

  const selectedCaseObjects = useMemo(() => {
    return MOCK_LEGAL_CASES.filter(c => selectedResults.includes(c.id));
  }, [selectedResults]);

  return (
    <Stack spacing={2}>
      <Typography component="h1" variant="h4" sx={{ fontWeight: 700 }}>
        Legal Research
      </Typography>
      <Card>
        <CardContent>
          <Typography color="text.secondary" variant="body2" sx={{ mb: 3 }}>
            Search precedents, statutes, and references with advanced filters and citation-ready
            output.
          </Typography>

          <SearchBar
            query={query}
            onQueryChange={setQuery}
            advancedEnabled={advancedEnabled}
            onAdvancedToggle={setAdvancedEnabled}
            onSearch={handleSearch}
          />

          <Collapse in={advancedEnabled} unmountOnExit>
            <AdvancedFilters filters={filters} onChange={setFilters} />
          </Collapse>
        </CardContent>
      </Card>

      {hasSearched && (
        <Box sx={{ mt: 2 }}>
          <ExportResultsPanel
            selectedCases={selectedCaseObjects}
            isExporting={isExporting}
            setIsExporting={setIsExporting}
            onClearSelection={() => { setSelectedResults([]); }}
          />

          <ResultsList
            results={paginatedResults}
            query={activeQuery}
            totalCount={filteredResults.length}
            selectedIds={selectedResults}
            onToggleSelection={handleToggleSelection}
            onToggleAll={handleToggleAll}
            isAllSelected={filteredResults.length > 0 && selectedResults.length === filteredResults.length}
            isExporting={isExporting}
          />

          {totalPages > 1 && (
            <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', mt: 4, mb: 4, gap: 1 }}>
              {selectedResults.length > 0 && (
                <Chip
                  label={`${selectedResults.length} Selected`}
                  color="primary"
                  size="small"
                  variant="outlined"
                />
              )}
              <Pagination
                count={totalPages}
                page={page}
                onChange={handlePageChange}
                color="primary"
                size="large"
                disabled={isExporting}
              />
            </Box>
          )}
        </Box>
      )}
    </Stack>
  );
};

export default LegalResearchPage;