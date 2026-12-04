import { Box, Button, Grid, Paper, Stack, Typography } from '@mui/material'
import { useNavigate } from 'react-router-dom'
import ModuleHeader from '../components/pibo/ModuleHeader'
import { ROLE_LABELS, ROLES } from '../constants/roles'
import useAuth from '../hooks/useAuth'
import { getDashboardRoute } from '../utils/auth'

const workspaceCards = [
  {
    title: 'Add Client',
    description: 'Start a fresh PIBO company onboarding record for a new client.',
    actionLabel: 'Open Onboarding',
    actionPath: '/plastic-waste/pibo/company-basic-info',
    accent: '#0ea5e9',
  },
  {
    title: 'Client List',
    description: 'Manage saved clients, edit onboarding records, and start audit review from one place.',
    actionLabel: 'Open Client List',
    actionPath: '/plastic-waste/pibo/clients',
    accent: '#22c55e',
  },
  {
    title: 'Audit Queue',
    description: 'Track clients that are ready for audit and review workflows.',
    actionLabel: 'Coming Soon',
    actionPath: '',
    accent: '#f59e0b',
    disabled: true,
  },
]

function PiboWorkspacePage() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const roleLabel = ROLE_LABELS[user?.role] || ''
  const readOnly = user?.role === ROLES.AUDITOR

  return (
    <Box className="page-shell dashboard-page" sx={{ gap: 3 }}>
      <ModuleHeader
        title="PIBO Workspace"
        subtitle="Choose whether to add a new client or manage existing PIBO client onboarding records."
        roleLabel={roleLabel}
        readOnly={readOnly}
      />

      <Paper sx={{ p: 3, borderRadius: 4 }}>
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
          <Button variant="outlined" onClick={() => navigate(getDashboardRoute(user?.role))}>
            Back To Dashboard
          </Button>
        </Stack>
      </Paper>

      <Grid container spacing={3}>
        {workspaceCards.map((card) => (
          <Grid key={card.title} size={{ xs: 12, md: 4 }}>
            <Paper
              sx={{
                p: 3,
                borderRadius: 4,
                border: `1px solid ${card.accent}33`,
                minHeight: '100%',
                display: 'grid',
                gap: 2,
              }}
            >
              <Box
                sx={{
                  width: 56,
                  height: 56,
                  borderRadius: 3,
                  display: 'grid',
                  placeItems: 'center',
                  backgroundColor: `${card.accent}1a`,
                  color: card.accent,
                  fontWeight: 700,
                  fontSize: 22,
                }}
              >
                {card.title.slice(0, 1)}
              </Box>
              <Typography variant="h6" sx={{ fontWeight: 700 }}>
                {card.title}
              </Typography>
              <Typography variant="body2" sx={{ color: '#475569' }}>
                {card.description}
              </Typography>
              <Box sx={{ mt: 'auto' }}>
                <Button
                  variant={card.disabled ? 'outlined' : 'contained'}
                  disabled={card.disabled}
                  onClick={() => {
                    if (card.actionPath) {
                      navigate(card.actionPath)
                    }
                  }}
                >
                  {card.actionLabel}
                </Button>
              </Box>
            </Paper>
          </Grid>
        ))}
      </Grid>
    </Box>
  )
}

export default PiboWorkspacePage
