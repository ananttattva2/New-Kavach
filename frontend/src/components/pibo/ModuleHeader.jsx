import { Box, Chip, Stack, Typography } from '@mui/material'

function ModuleHeader({ title, subtitle, clientCode, roleLabel, readOnly }) {
  return (
    <Box
      sx={{
        p: 3,
        borderRadius: 4,
        border: '1px solid #cbd5e1',
        backgroundColor: '#ffffff',
        boxShadow: '0 12px 30px rgba(15, 23, 42, 0.08)',
      }}
    >
      <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} justifyContent="space-between">
        <Box>
          <Typography variant="overline" sx={{ color: '#0ea5e9', fontWeight: 700 }}>
            Plastic Waste | PIBO Client Registration
          </Typography>
          <Typography variant="h4" sx={{ color: '#0f172a', fontWeight: 700 }}>
            {title}
          </Typography>
          <Typography variant="body1" sx={{ color: '#475569', mt: 1 }}>
            {subtitle}
          </Typography>
        </Box>

        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
          {roleLabel ? <Chip label={`Role: ${roleLabel}`} color="primary" variant="outlined" /> : null}
          {clientCode ? <Chip label={`Client Code: ${clientCode}`} color="success" variant="outlined" /> : null}
          {readOnly ? <Chip label="Read Only" color="warning" /> : null}
        </Stack>
      </Stack>
    </Box>
  )
}

export default ModuleHeader
