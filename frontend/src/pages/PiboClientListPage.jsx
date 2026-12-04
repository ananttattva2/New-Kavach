import { useEffect, useMemo, useState } from 'react'
import {
  Alert,
  Box,
  Button,
  Chip,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material'
import { useNavigate } from 'react-router-dom'
import apiClient from '../api/client'
import ModuleHeader from '../components/pibo/ModuleHeader'
import { ROLE_LABELS, ROLES } from '../constants/roles'
import useAuth from '../hooks/useAuth'

const statusColorMap = {
  Completed: 'success',
  'In Progress': 'warning',
}

function PiboClientListPage() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [clients, setClients] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  const roleLabel = useMemo(() => ROLE_LABELS[user?.role] || '', [user?.role])
  const readOnly = user?.role === ROLES.AUDITOR

  useEffect(() => {
    const loadClients = async () => {
      setIsLoading(true)
      setError('')

      try {
        const { data } = await apiClient.get('/pibo/company-basic-info')
        setClients(data.clients || [])
      } catch (requestError) {
        setError(requestError.response?.data?.message || 'Unable to load PIBO clients.')
      } finally {
        setIsLoading(false)
      }
    }

    loadClients()
  }, [])

  return (
    <Box className="page-shell dashboard-page" sx={{ gap: 3 }}>
      <ModuleHeader
        title="PIBO Client List"
        subtitle="View existing PIBO clients separately and use quick actions for edit, continue onboarding, or start audit."
        roleLabel={roleLabel}
        readOnly={readOnly}
      />

      <Paper sx={{ p: 3, borderRadius: 4 }}>
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
          <Button variant="outlined" onClick={() => navigate('/plastic-waste/pibo')}>
            Back To PIBO
          </Button>
          {!readOnly ? (
            <Button variant="contained" onClick={() => navigate('/plastic-waste/pibo/company-basic-info')}>
              Add Client
            </Button>
          ) : null}
        </Stack>
      </Paper>

      {error ? <Alert severity="error">{error}</Alert> : null}
      {isLoading ? <Alert severity="info">Loading PIBO clients...</Alert> : null}

      <Paper sx={{ p: 3, borderRadius: 4 }}>
        <Typography variant="h6" sx={{ mb: 2 }}>
          Existing Clients
        </Typography>

        {!isLoading && clients.length === 0 ? (
          <Alert severity="info">No PIBO clients found yet. Use `Add Client` to create the first record.</Alert>
        ) : null}

        {clients.length > 0 ? (
          <TableContainer sx={{ border: '1px solid #cbd5e1', borderRadius: 3 }}>
            <Table size="small">
              <TableHead sx={{ backgroundColor: '#f8fafc' }}>
                <TableRow>
                  <TableCell>Client Code</TableCell>
                  <TableCell>Client Legal Name</TableCell>
                  <TableCell>Category</TableCell>
                  <TableCell>State</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell>Audit Status</TableCell>
                  <TableCell>Last Updated</TableCell>
                  <TableCell>Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {clients.map((client) => (
                  <TableRow key={client.id}>
                    <TableCell sx={{ fontWeight: 700 }}>{client.clientCode}</TableCell>
                    <TableCell>
                      <Stack spacing={0.5}>
                        <Typography variant="body2" sx={{ fontWeight: 600 }}>
                          {client.clientLegalName}
                        </Typography>
                        <Typography variant="caption" sx={{ color: '#64748b' }}>
                          {client.tradeName}
                        </Typography>
                      </Stack>
                    </TableCell>
                    <TableCell>{client.piboCategory}</TableCell>
                    <TableCell>{client.state || '-'}</TableCell>
                    <TableCell>
                      <Chip
                        size="small"
                        label={client.status}
                        color={statusColorMap[client.status] || 'default'}
                        variant="outlined"
                      />
                    </TableCell>
                    <TableCell>{client.auditStatus}</TableCell>
                    <TableCell>
                      {client.updatedAt ? new Date(client.updatedAt).toLocaleString() : '-'}
                    </TableCell>
                    <TableCell sx={{ minWidth: 280 }}>
                      <Stack direction={{ xs: 'column', md: 'row' }} spacing={1}>
                        <Button
                          variant="outlined"
                          onClick={() =>
                            navigate(`/plastic-waste/pibo/company-basic-info?clientId=${client.id}`)
                          }
                        >
                          {readOnly ? 'View' : 'Edit'}
                        </Button>
                        {!readOnly ? (
                          <Button
                            variant="contained"
                            color="success"
                            onClick={() =>
                              navigate(
                                `/plastic-waste/pibo/company-basic-info?clientId=${client.id}&mode=audit`,
                              )
                            }
                            disabled={!client.canStartAudit}
                          >
                            Start Audit
                          </Button>
                        ) : (
                          <Button
                            variant="contained"
                            color="success"
                            onClick={() =>
                              navigate(
                                `/plastic-waste/pibo/company-basic-info?clientId=${client.id}&mode=audit`,
                              )
                            }
                          >
                            Open Audit
                          </Button>
                        )}
                      </Stack>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        ) : null}
      </Paper>
    </Box>
  )
}

export default PiboClientListPage
