import DeleteIcon from '@mui/icons-material/Delete';
import FilterListIcon from '@mui/icons-material/FilterList';
import SearchIcon from '@mui/icons-material/Search';
import VisibilityIcon from '@mui/icons-material/Visibility';
import {
    Alert,
    Box,
    Button,
    Checkbox,
    Chip,
    CircularProgress,
    Dialog,
    DialogActions,
    DialogContent,
    DialogContentText,
    DialogTitle,
    IconButton,
    InputAdornment,
    MenuItem,
    Select,
    Snackbar,
    Stack,
    TextField,
    Toolbar,
    Tooltip,
    Typography,
} from '@mui/material';
import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';

import type { DocumentData } from '@app/routes/AppRouter';

import { AppDataTable, AppCard } from '../../../../components/ui';

import type { ColumnDef } from '../../../../components/ui';
import type { SelectChangeEvent } from '@mui/material';

/* ─── Status badge ────────────────────────────────────────── */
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
            return (
                <Chip
                    label="Pending Deletion"
                    size="small"
                    variant="filled"
                    sx={{ bgcolor: 'grey.300', color: 'text.secondary' }}
                />
            );
        case 'uploaded':
        default:
            return <Chip label="Uploaded" color="default" size="small" variant="outlined" />;
    }
};

/* ─── DocumentList ────────────────────────────────────────── */
interface DocumentListProps {
    documents: DocumentData[];
    setDocuments: React.Dispatch<React.SetStateAction<DocumentData[]>>;
}

export const DocumentList: React.FC<DocumentListProps> = ({ documents, setDocuments }) => {
    const navigate = useNavigate();

    /* table state */
    const [selected, setSelected] = useState<string[]>([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState<string>('all');

    /* delete dialog state */
    const [pendingDoc, setPendingDoc] = useState<DocumentData | null>(null);
    const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
    const [toastMessage, setToastMessage] = useState<string | null>(null);

    /* ── filtering ─────────────────────────────────────── */
    const filteredData = useMemo(() => {
        let result = documents;
        if (searchQuery)
            result = result.filter((doc) =>
                doc.fileName.toLowerCase().includes(searchQuery.toLowerCase()),
            );
        if (statusFilter !== 'all')
            result = result.filter((doc) => doc.status === statusFilter);
        return result;
    }, [documents, searchQuery, statusFilter]);

    /* ── bulk select ───────────────────────────────────── */
    const numSelected = selected.length;
    const rowCount = filteredData.length;

    const handleSelectAllClick = (event: React.ChangeEvent<HTMLInputElement>) => {
        setSelected(event.target.checked ? filteredData.map((d) => d.documentId) : []);
    };

    const handleClickCheckbox = (event: React.MouseEvent<unknown>, id: string) => {
        event.stopPropagation();
        setSelected((prev) =>
            prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id],
        );
    };

    /* ── soft delete ───────────────────────────────────── */
    const handleDeleteClick = (doc: DocumentData) => {
        setPendingDoc(doc);                       // open confirmation dialog
    };

    const handleConfirmDelete = () => {
        if (!pendingDoc) return;

        // Simulate 10% chance of error (matches DocumentDetail behavior)
        if (Math.random() > 0.9) {
            setToastMessage('An error occurred during deletion. Please try again.');
            setPendingDoc(null);
            return;
        }

        // Soft-delete: update status in shared documents state
        setDocuments((prev) =>
            prev.map((doc) =>
                doc.documentId === pendingDoc.documentId
                    ? { ...doc, status: 'pendingDeletion' as const }
                    : doc,
            ),
        );

        setToastMessage(`"${pendingDoc.fileName}" moved to pending deletion queue.`);
        setPendingDoc(null);
        setSelected((prev) => prev.filter((id) => id !== pendingDoc.documentId));
    };

    const handleCancelDelete = () => { setPendingDoc(null); };

    /* ── bulk soft delete ──────────────────────────────── */
    const handleBulkDeleteClick = () => { setBulkDeleteOpen(true); };

    const handleBulkConfirmDelete = () => {
        const ids = new Set(selected);
        const eligibleCount = documents.filter(
            (doc) => ids.has(doc.documentId) && doc.status !== 'pendingDeletion',
        ).length;

        setDocuments((prev) =>
            prev.map((doc) =>
                ids.has(doc.documentId) && doc.status !== 'pendingDeletion'
                    ? { ...doc, status: 'pendingDeletion' as const }
                    : doc,
            ),
        );

        setBulkDeleteOpen(false);
        setSelected([]);
        setToastMessage(
            eligibleCount === 1
                ? '1 document moved to pending deletion.'
                : `${String(eligibleCount)} documents moved to pending deletion.`,
        );
    };

    const handleBulkCancelDelete = () => { setBulkDeleteOpen(false); };


    /* ── columns ───────────────────────────────────────── */
    const columns: ColumnDef<DocumentData>[] = [
        {
            id: 'select',
            label: '',
            minWidth: 50,
            renderCell: (row: DocumentData) => (
                <Checkbox
                    color="primary"
                    checked={selected.includes(row.documentId)}
                    onClick={(e) => { handleClickCheckbox(e, row.documentId); }}
                    inputProps={{ 'aria-label': `select document ${row.fileName}` }}
                />
            ),
        },
        {
            id: 'fileName',
            label: 'File Name',
            sortable: true,
            renderCell: (row: DocumentData) => (
                <Typography
                    variant="body2"
                    fontWeight="medium"
                    sx={{ cursor: 'pointer' }}
                    onClick={() => { navigate(`/documents/${row.documentId}`); }}
                >
                    {row.fileName}
                </Typography>
            ),
        },
        {
            id: 'fileType',
            label: 'Type',
            renderCell: (row: DocumentData) => (
                <Typography
                    variant="body2"
                    color="text.secondary"
                    sx={{ textTransform: 'uppercase', fontSize: '0.75rem' }}
                >
                    {row.fileType.split('/').pop() ?? row.fileType}
                </Typography>
            ),
        },
        {
            id: 'uploadedAt',
            label: 'Uploaded At',
            sortable: true,
            renderCell: (row: DocumentData) => (
                <>
                    {new Date(row.uploadedAt).toLocaleDateString()}{' '}
                    {new Date(row.uploadedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </>
            ),
        },
        { id: 'pageCount', label: 'Pages', align: 'right', sortable: true },
        {
            id: 'status',
            label: 'Status',
            align: 'center',
            sortable: true,
            renderCell: (row: DocumentData) => <StatusBadge status={row.status} />,
        },
        {
            id: 'actions',
            label: 'Actions',
            align: 'right',
            renderCell: (row: DocumentData) => (
                <Stack direction="row" spacing={1} justifyContent="flex-end">
                    <Tooltip title="View Document">
                        <IconButton
                            aria-label="View document"
                            size="small"
                            onClick={(e) => { e.stopPropagation(); navigate(`/documents/${row.documentId}`); }}
                        >
                            <VisibilityIcon fontSize="small" />
                        </IconButton>
                    </Tooltip>

                    <Tooltip title={row.status === 'pendingDeletion' ? 'Already pending deletion' : 'Delete'}>
                        {/* Wrap in span so Tooltip works even when button is disabled */}
                        <span>
                            <IconButton
                                aria-label="Delete document"
                                size="small"
                                color="error"
                                disabled={row.status === 'pendingDeletion'}
                                onClick={(e) => { e.stopPropagation(); handleDeleteClick(row); }}
                            >
                                <DeleteIcon fontSize="small" />
                            </IconButton>
                        </span>
                    </Tooltip>
                </Stack>
            ),
        },
    ];

    /* ── render ────────────────────────────────────────── */
    return (
        <>
            <AppCard noPadding>
                <Toolbar
                    sx={{
                        pl: 2,
                        pr: 1,
                        display: 'flex',
                        justifyContent: 'space-between',
                        flexWrap: 'wrap',
                        gap: 2,
                        py: 2,
                    }}
                >
                    {numSelected > 0 ? (
                        <Typography color="inherit" variant="subtitle1" component="div">
                            <Checkbox
                                checked
                                indeterminate={numSelected < rowCount}
                                onChange={handleSelectAllClick}
                                sx={{ mr: 1 }}
                            />
                            {numSelected} selected
                        </Typography>
                    ) : (
                        <Typography variant="h6" component="div">
                            <Checkbox checked={false} onChange={handleSelectAllClick} sx={{ mr: 1 }} />
                            Uploaded Documents
                        </Typography>
                    )}

                    <Stack direction="row" spacing={2} sx={{ flexGrow: 1, justifyContent: 'flex-end', alignItems: 'center' }}>
                        <TextField
                            size="small"
                            placeholder="Search by file name..."
                            value={searchQuery}
                            onChange={(e) => { setSearchQuery(e.target.value); }}
                            slotProps={{
                                input: {
                                    startAdornment: (
                                        <InputAdornment position="start">
                                            <SearchIcon fontSize="small" />
                                        </InputAdornment>
                                    ),
                                },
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
                            <Tooltip title={`Delete ${String(numSelected)} selected`}>
                                <span>
                                    <IconButton
                                        aria-label="delete selected"
                                        color="error"
                                        onClick={handleBulkDeleteClick}
                                    >
                                        <DeleteIcon />
                                    </IconButton>
                                </span>
                            </Tooltip>
                        )}
                    </Stack>
                </Toolbar>

                <AppDataTable<DocumentData>
                    columns={columns}
                    data={filteredData}
                    keyExtractor={(row: DocumentData) => row.documentId}
                    enablePagination
                    defaultOrderBy="uploadedAt"
                    defaultOrder="desc"
                    rowsPerPage={10}
                    emptyMessage="No documents found"
                />
            </AppCard>

            {/* ── Bulk confirmation dialog ────────────────── */}
            <Dialog
                open={bulkDeleteOpen}
                onClose={handleBulkCancelDelete}
                aria-labelledby="bulk-delete-dialog-title"
                aria-describedby="bulk-delete-dialog-description"
            >
                <DialogTitle id="bulk-delete-dialog-title">
                    Confirm Bulk Deletion
                </DialogTitle>
                <DialogContent>
                    <DialogContentText id="bulk-delete-dialog-description">
                        Are you sure you want to delete{' '}
                        <strong>{numSelected} selected document{numSelected !== 1 ? 's' : ''}</strong>?
                        <Box sx={{ mt: 2 }}>
                            <Alert severity="warning" variant="standard">
                                Selected documents will be permanently deleted after 48 hours.
                                Documents already in &quot;Pending Deletion&quot; will be skipped.
                            </Alert>
                        </Box>
                    </DialogContentText>
                </DialogContent>
                <DialogActions sx={{ p: 2, pt: 0 }}>
                    <Button onClick={handleBulkCancelDelete} color="inherit">Cancel</Button>
                    <Button onClick={handleBulkConfirmDelete} color="error" variant="contained" autoFocus>
                        Delete {numSelected} Document{numSelected !== 1 ? 's' : ''}
                    </Button>
                </DialogActions>
            </Dialog>

            {/* ── Single-row confirmation dialog ─────────── */}
            <Dialog
                open={Boolean(pendingDoc)}
                onClose={handleCancelDelete}
                aria-labelledby="delete-dialog-title"
                aria-describedby="delete-dialog-description"
            >
                <DialogTitle id="delete-dialog-title">Confirm Document Deletion</DialogTitle>
                <DialogContent>
                    <DialogContentText id="delete-dialog-description">
                        Are you sure you want to delete{' '}
                        <strong>{pendingDoc?.fileName}</strong>?
                        <Box sx={{ mt: 2 }}>
                            <Alert severity="warning" variant="standard">
                                This document will be permanently deleted after 48 hours.
                                You can undo this action from the document details page within that timeframe.
                            </Alert>
                        </Box>
                    </DialogContentText>
                </DialogContent>
                <DialogActions sx={{ p: 2, pt: 0 }}>
                    <Button onClick={handleCancelDelete} color="inherit">Cancel</Button>
                    <Button onClick={handleConfirmDelete} color="error" variant="contained" autoFocus>
                        Confirm Delete
                    </Button>
                </DialogActions>
            </Dialog>

            {/* ── Toast ─────────────────────────────────── */}
            <Snackbar
                open={Boolean(toastMessage)}
                autoHideDuration={4000}
                onClose={() => { setToastMessage(null); }}
                message={toastMessage}
                anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
            />
        </>
    );
};
