import DeleteIcon from '@mui/icons-material/Delete';
import FilterListIcon from '@mui/icons-material/FilterList';
import SearchIcon from '@mui/icons-material/Search';
import VisibilityIcon from '@mui/icons-material/Visibility';
import {
    Box, Checkbox, IconButton, Typography,
    Chip, TextField, MenuItem, Select, InputAdornment, Stack, Tooltip, CircularProgress,
    Toolbar
} from '@mui/material';
import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';

import type { DocumentData } from '@app/routes/AppRouter';

import { AppDataTable, AppCard } from '../../../../components/ui';

import type { ColumnDef} from '../../../../components/ui';
import type { SelectChangeEvent
} from '@mui/material';

const StatusBadge: React.FC<{ status: DocumentData['status'] }> = ({ status }) => {
    switch (status) {
        case 'processing':
            return (
                <Chip icon={<CircularProgress size={14} sx={{ color: 'warning.dark' }} />} label="Processing" color="warning" size="small" variant="outlined" sx={{ fontWeight: 'bold' }} />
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
}

interface DocumentListProps {
    documents: DocumentData[];
    setDocuments: React.Dispatch<React.SetStateAction<DocumentData[]>>;
}

export const DocumentList: React.FC<DocumentListProps> = ({ documents, setDocuments }) => {
    const navigate = useNavigate();
    const [selected, setSelected] = useState<string[]>([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState<string>('all');

    const handleSelectAllClick = (event: React.ChangeEvent<HTMLInputElement>) => {
        if (event.target.checked) {
            setSelected(filteredData.map(d => d.documentId));
        } else {
            setSelected([]);
        }
    };

    const handleClickCheckbox = (event: React.MouseEvent<unknown>, id: string) => {
        event.stopPropagation();
        setSelected(prev =>
            prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
        );
    };

    const filteredData = useMemo(() => {
        let result = documents;
        if (searchQuery) result = result.filter(doc => doc.fileName.toLowerCase().includes(searchQuery.toLowerCase()));
        if (statusFilter !== 'all') result = result.filter(doc => doc.status === statusFilter);
        return result;
    }, [documents, searchQuery, statusFilter]);

    const numSelected = selected.length;
    const rowCount = filteredData.length;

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
            )
        },
        {
            id: 'fileName',
            label: 'File Name',
            sortable: true,
            renderCell: (row: DocumentData) => (
                <Typography variant="body2" fontWeight="medium" sx={{ cursor: 'pointer' }} onClick={() => { navigate(`/documents/${row.documentId}`); }}>
                    {row.fileName}
                </Typography>
            )
        },
        {
            id: 'fileType',
            label: 'Type',
            renderCell: (row: DocumentData) => (
                <Typography variant="body2" color="text.secondary" sx={{ textTransform: 'uppercase', fontSize: '0.75rem' }}>
                    {row.fileType.split('/').pop() || row.fileType}
                </Typography>
            )
        },
        {
            id: 'uploadedAt',
            label: 'Uploaded At',
            sortable: true,
            renderCell: (row: DocumentData) => (
                <>{new Date(row.uploadedAt).toLocaleDateString()} {new Date(row.uploadedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</>
            )
        },
        { id: 'pageCount', label: 'Pages', align: 'right', sortable: true },
        {
            id: 'status',
            label: 'Status',
            align: 'center',
            sortable: true,
            renderCell: (row: DocumentData) => <StatusBadge status={row.status} />
        },
        {
            id: 'actions',
            label: 'Actions',
            align: 'right',
            renderCell: (row: DocumentData) => (
                <Stack direction="row" spacing={1} justifyContent="flex-end">
                    <Tooltip title="View Document">
                        <IconButton aria-label="View document" size="small" onClick={(e) => { e.stopPropagation(); navigate(`/documents/${row.documentId}`); }}>
                            <VisibilityIcon fontSize="small" />
                        </IconButton>
                    </Tooltip>
                    <Tooltip title="Delete">
                        <IconButton aria-label="Delete document" size="small" color="error" disabled={row.status === 'pendingDeletion'} onClick={(e) => { e.stopPropagation(); console.log('Delete', row.documentId); }}>
                            <DeleteIcon fontSize="small" />
                        </IconButton>
                    </Tooltip>
                </Stack>
            )
        }
    ];

    return (
        <AppCard noPadding>
            <Toolbar sx={{ pl: 2, pr: 1, display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 2, py: 2 }}>
                {numSelected > 0 ? (
                    <Typography color="inherit" variant="subtitle1" component="div">
                        <Checkbox checked indeterminate={numSelected < rowCount} onChange={handleSelectAllClick} sx={{ mr: 1 }} />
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
                        InputProps={{ startAdornment: <InputAdornment position="start"><SearchIcon fontSize="small" /></InputAdornment> }}
                        sx={{ width: { xs: '100%', sm: '250px' } }}
                    />

                    <Select
                        size="small"
                        value={statusFilter}
                        onChange={(e: SelectChangeEvent) => { setStatusFilter(e.target.value); }}
                        displayEmpty
                        startAdornment={<InputAdornment position="start"><FilterListIcon fontSize="small" /></InputAdornment>}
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
    );
};
