import {
  Alert,
  Button,
  Link,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material'

function PiboDocumentTable({ rows, readOnly, onFieldChange, onFileChange, onUpload }) {
  return (
    <TableContainer sx={{ border: '1px solid #cbd5e1', borderRadius: 3 }}>
      <Table>
        <TableHead sx={{ backgroundColor: '#eff6ff' }}>
          <TableRow>
            <TableCell>Document Type</TableCell>
            <TableCell>Certificate Number</TableCell>
            <TableCell>Date</TableCell>
            <TableCell>Upload</TableCell>
            <TableCell>Status</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={row.documentType}>
              <TableCell sx={{ minWidth: 180 }}>{row.documentType}</TableCell>
              <TableCell>
                <TextField
                  size="small"
                  value={row.certificateNumber}
                  onChange={(event) =>
                    onFieldChange(row.documentType, 'certificateNumber', event.target.value)
                  }
                  disabled={readOnly}
                  fullWidth
                />
              </TableCell>
              <TableCell>
                <TextField
                  type="date"
                  size="small"
                  value={row.certificateDate}
                  onChange={(event) =>
                    onFieldChange(row.documentType, 'certificateDate', event.target.value)
                  }
                  disabled={readOnly}
                  fullWidth
                />
              </TableCell>
              <TableCell>
                <Stack direction={{ xs: 'column', md: 'row' }} spacing={1}>
                  <Button variant="outlined" component="label" disabled={readOnly}>
                    Choose File
                    <input
                      hidden
                      type="file"
                      accept=".pdf,.png,.jpg,.jpeg,.docx"
                      onChange={(event) =>
                        onFileChange(row.documentType, event.target.files?.[0] || null)
                      }
                    />
                  </Button>
                  <Button
                    variant="contained"
                    onClick={() => onUpload(row.documentType)}
                    disabled={readOnly || !row.file || row.isUploading}
                  >
                    {row.isUploading ? 'Uploading...' : 'Upload'}
                  </Button>
                </Stack>
                {row.file ? (
                  <Typography variant="caption" sx={{ display: 'block', mt: 1 }}>
                    {row.file.name}
                  </Typography>
                ) : null}
              </TableCell>
              <TableCell>
                {row.documentUrl ? (
                  <Link href={row.documentUrl} target="_blank" rel="noreferrer">
                    View File
                  </Link>
                ) : (
                  <Typography variant="body2" sx={{ color: '#64748b' }}>
                    Pending
                  </Typography>
                )}
                {row.message ? (
                  <Alert severity={row.error ? 'error' : 'success'} sx={{ mt: 1 }}>
                    {row.message}
                  </Alert>
                ) : null}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  )
}

export default PiboDocumentTable
