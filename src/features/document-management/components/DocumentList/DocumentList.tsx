import DeleteIcon from '@mui/icons-material/Delete';
import FilterListIcon from '@mui/icons-material/FilterList';
import SearchIcon from '@mui/icons-material/Search';
import VisibilityIcon from '@mui/icons-material/Visibility';
import {
    Box, Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
    TablePagination, TableSortLabel, Paper, Checkbox, IconButton, Typography,
    Chip, TextField, MenuItem, Select, InputAdornment, Stack, Tooltip, CircularProgress,
    Toolbar
} from '@mui/material';
import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';

import type { DocumentData } from '@app/routes/AppRouter';

import type { SelectChangeEvent
} from '@mui/material';

type Order = 'asc' | 'desc';
type OrderBy = 'fileName' | 'uploadedAt';

const StatusBadge: React.FC<{ status: DocumentData['status'] }> = ({ status }) => {
    switch (status) {
        case 'processing':
            return (
                <Chip
                    icon={<CircularProgress size={14} sx={{ color: 'warning.dark' }} />}
                    label="Processing"
                    color="warning"
                    size="small"
                    variant="outlined"
                    sx={{ fontWeight: 'bold' }}
                />
            );
        case 'indexed':
            return <Chip label="Indexed" color="success" size="small" variant="filled" />;
        case 'failed':
            return <Chip label="Failed" color="error" size="small" variant="filled" />;
        case 'pendingDeletion':
            return <Chip label="Pending Deletion" size="small" variant="filled" sx={{ bgcolor: 'grey.300', color: 'text.secondary' }} />;
        case 'uploaded':
        default:
            return <Chip label="Uploaded" color="default" size="small" variant="outlined" />;
    }
};

interface DocumentListProps {
    documents: DocumentData[];
    setDocuments: React.Dispatch<React.SetStateAction<DocumentData[]>>;
}

export const DocumentList: React.FC<DocumentListProps> = ({ documents, setDocuments }) => {
    const navigate = useNavigate();
    const [order, setOrder] = useState<Order>('desc');
    const [orderBy, setOrderBy] = useState<OrderBy>('uploadedAt');
    const [selected, setSelected] = useState<string[]>([]);
    const [page, setPage] = useState(0);
    const [rowsPerPage, setRowsPerPage] = useState(10);
    const [searchQuery, setSearchQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState<string>('all');

    const handleRequestSort = (property: OrderBy) => {
        const isAsc = orderBy === property && order === 'asc';
        setOrder(isAsc ? 'desc' : 'asc');
        setOrderBy(property);
    };

    const handleSelectAllClick = (event: React.ChangeEvent<HTMLInputElement>) => {
        if (event.target.checked) {
            const newSelecteds = filteredAndSortedData.map((n) => n.documentId);
            setSelected(newSelecteds);
            return;
        }
        setSelected([]);
    };

    const handleClickCheckbox = (event: React.MouseEvent<unknown>, id: string) => {
        event.stopPropagation();
        const selectedIndex = selected.indexOf(id);
        let newSelected: string[] = [];

        if (selectedIndex === -1) {
            newSelected = newSelected.concat(selected, id);
        } else if (selectedIndex === 0) {
            newSelected = newSelected.concat(selected.slice(1));
        } else if (selectedIndex === selected.length - 1) {
            newSelected = newSelected.concat(selected.slice(0, -1));
        } else if (selectedIndex > 0) {
            newSelected = newSelected.concat(
                selected.slice(0, selectedIndex),
                selected.slice(selectedIndex + 1),
            );
        }
        setSelected(newSelected);
    };

    const handleRowClick = (id: string) => {
        navigate(`/documents/${id}`);
    };

    const handleChangePage = (_event: unknown, newPage: number) => {
        setPage(newPage);
    };

    const handleChangeRowsPerPage = (event: React.ChangeEvent<HTMLInputElement>) => {
        setRowsPerPage(parseInt(event.target.value, 10));
        setPage(0);
    };

    const isSelected = (id: string) => selected.includes(id);

    const filteredAndSortedData = useMemo(() => {
        let result = [...documents];

        // Filter by search query
        if (searchQuery) {
            result = result.filter(doc => doc.fileName.toLowerCase().includes(searchQuery.toLowerCase()));
        }

        // Filter by status
        if (statusFilter !== 'all') {
            result = result.filter(doc => doc.status === statusFilter);
        }

        // Sort
        result.sort((a, b) => {
            const isAsc = order === 'asc';
            if (orderBy === 'fileName') {
                return isAsc ? a.fileName.localeCompare(b.fileName) : b.fileName.localeCompare(a.fileName);
            } else {
                return isAsc
                    ? new Date(a.uploadedAt).getTime() - new Date(b.uploadedAt).getTime()
                    : new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime();
            }
        });

        return result;
    }, [documents, order, orderBy, searchQuery, statusFilter]);

    const pagedData = filteredAndSortedData.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage);

    const numSelected = selected.length;
    const rowCount = filteredAndSortedData.length;

    return (
        <Box sx={{ width: '100%' }}>
            <Paper sx={{ width: '100%', mb: 2 }}>
                <Toolbar sx={{ pl: 2, pr: 1, display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 2, py: 2 }}>
                    {numSelected > 0 ? (
                        <Typography color="inherit" variant="subtitle1" component="div">
                            {numSelected} selected
                        </Typography>
                    ) : (
                        <Typography variant="h6" component="div">
                            Uploaded Documents
                        </Typography>
                    )}

                    <Stack direction="row" spacing={2} sx={{ flexGrow: 1, justifyContent: 'flex-end', alignItems: 'center' }}>
                        <TextField
                            size="small"
                            placeholder="Search by file name..."
                            value={searchQuery}
                            onChange={(e) => { setSearchQuery(e.target.value); }}
                            InputProps={{
                                startAdornment: (
                                    <InputAdornment position="start">
                                        <SearchIcon fontSize="small" />
                                    </InputAdornment>
                                ),
                            }}
                            sx={{ width: { xs: '100%', sm: '250px' } }}
                        />

                        <Select
                            size="small"
                            value={statusFilter}
                            onChange={(e: SelectChangeEvent) => { setStatusFilter(e.target.value); }}
                            displayEmpty
                            startAdornment={
                                <InputAdornment position="start">
                                    <FilterListIcon fontSize="small" />
                                </InputAdornment>
                            }
                            sx={{ width: { xs: '100%', sm: '200px' } }}
                        >
                            <MenuItem value="all">All Statuses</MenuItem>
                            <MenuItem value="uploaded">Uploaded</MenuItem>
                            <MenuItem value="processing">Processing</MenuItem>
                            <MenuItem value="indexed">Indexed</MenuItem>
                            <MenuItem value="failed">Failed</MenuItem>
                        </Select>

                        {numSelected > 0 && (
                            <Tooltip title="Delete selected">
                                <IconButton aria-label="delete selected" color="error">
                                    <DeleteIcon />
                                </IconButton>
                            </Tooltip>
                        )}
                    </Stack>
                </Toolbar>

                <TableContainer>
                    <Table sx={{ minWidth: 700 }} aria-labelledby="tableTitle" size="medium">
                        <TableHead>
                            <TableRow>
                                <TableCell padding="checkbox">
                                    <Checkbox
                                        color="primary"
                                        indeterminate={numSelected > 0 && numSelected < rowCount}
                                        checked={rowCount > 0 && numSelected === rowCount}
                                        onChange={handleSelectAllClick}
                                        inputProps={{ 'aria-label': 'select all documents' }}
                                    />
                                </TableCell>
                                <TableCell sortDirection={orderBy === 'fileName' ? order : false}>
                                    <TableSortLabel
                                        active={orderBy === 'fileName'}
                                        direction={orderBy === 'fileName' ? order : 'asc'}
                                        onClick={() => { handleRequestSort('fileName'); }}
                                    >
                                        File Name
                                    </TableSortLabel>
                                </TableCell>
                                <TableCell>Type</TableCell>
                                <TableCell sortDirection={orderBy === 'uploadedAt' ? order : false}>
                                    <TableSortLabel
                                        active={orderBy === 'uploadedAt'}
                                        direction={orderBy === 'uploadedAt' ? order : 'asc'}
                                        onClick={() => { handleRequestSort('uploadedAt'); }}
                                    >
                                        Uploaded At
                                    </TableSortLabel>
                                </TableCell>
                                <TableCell align="right">Pages</TableCell>
                                <TableCell align="center">Status</TableCell>
                                <TableCell align="right">Actions</TableCell>
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {pagedData.map((row) => {
                                const isItemSelected = isSelected(row.documentId);
                                const labelId = `enhanced-table-checkbox-${row.documentId}`;

                                return (
                                    <TableRow
                                        hover
                                        onClick={() => { handleRowClick(row.documentId); }}
                                        role="checkbox"
                                        aria-checked={isItemSelected}
                                        tabIndex={-1}
                                        key={row.documentId}
                                        selected={isItemSelected}
                                        sx={{ cursor: 'pointer' }}
                                    >
                                        <TableCell padding="checkbox">
                                            <Checkbox
                                                color="primary"
                                                checked={isItemSelected}
                                                onClick={(event) => { handleClickCheckbox(event, row.documentId); }}
                                                inputProps={{ 'aria-labelledby': labelId }}
                                            />
                                        </TableCell>
                                        <TableCell component="th" id={labelId} scope="row" padding="none">
                                            <Typography variant="body2" fontWeight="medium">
                                                {row.fileName}
                                            </Typography>
                                        </TableCell>
                                        <TableCell>
                                            <Typography variant="body2" color="text.secondary" sx={{ textTransform: 'uppercase', fontSize: '0.75rem' }}>
                                                {row.fileType.split('/').pop() || row.fileType}
                                            </Typography>
                                        </TableCell>
                                        <TableCell>
                                            {new Date(row.uploadedAt).toLocaleDateString()} {new Date(row.uploadedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                        </TableCell>
                                        <TableCell align="right">{row.pageCount}</TableCell>
                                        <TableCell align="center">
                                            <StatusBadge status={row.status} />
                                        </TableCell>
                                        <TableCell align="right">
                                            <Stack direction="row" spacing={1} justifyContent="flex-end">
                                                <Tooltip title="View Document">
                                                    <IconButton
                                                        size="small"
                                                        aria-label="view document"
                                                        onClick={(e) => { e.stopPropagation(); handleRowClick(row.documentId); }}
                                                    >
                                                        <VisibilityIcon fontSize="small" />
                                                    </IconButton>
                                                </Tooltip>
                                                <Tooltip title="Delete">
                                                    <IconButton
                                                        size="small"
                                                        aria-label="delete document"
                                                        color="error"
                                                        disabled={row.status === 'pendingDeletion'}
                                                        onClick={(e) => { e.stopPropagation(); console.log('Delete', row.documentId); }}
                                                    >
                                                        <DeleteIcon fontSize="small" />
                                                    </IconButton>
                                                </Tooltip>
                                            </Stack>
                                        </TableCell>
                                    </TableRow>
                                );
                            })}
                            {pagedData.length === 0 && (
                                <TableRow style={{ height: 53 * 2 }}>
                                    <TableCell colSpan={7} align="center">
                                        <Typography variant="body1" color="text.secondary">
                                            No documents found
                                        </Typography>
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </TableContainer>
                <TablePagination
                    rowsPerPageOptions={[5, 10, 25]}
                    component="div"
                    count={filteredAndSortedData.length}
                    rowsPerPage={rowsPerPage}
                    page={page}
                    onPageChange={handleChangePage}
                    onRowsPerPageChange={handleChangeRowsPerPage}
                />
            </Paper>
        </Box>
    );
};
