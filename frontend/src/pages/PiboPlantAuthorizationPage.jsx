import { useCallback, useEffect, useMemo, useState } from 'react'
import { Controller, useFieldArray, useForm } from 'react-hook-form'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import {
  Alert,
  Box,
  Button,
  Checkbox,
  FormControlLabel,
  MenuItem,
  Paper,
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
import apiClient from '../api/client'
import ModuleHeader from '../components/pibo/ModuleHeader'
import { ROLE_LABELS, ROLES } from '../constants/roles'
import {
  AUTHORIZATION_TYPES,
  DEFAULT_CAPACITY_UNIT,
  DEFAULT_KG_UNIT,
  DEFAULT_WATER_UNIT,
  DEFAULT_WEIGHT_UNIT,
  INDUSTRY_CATEGORIES,
  INDUSTRY_TYPES,
  WATER_SOURCE_TYPES,
} from '../constants/plantModule'
import { PIBO_STATES, STATE_CITY_OPTIONS } from '../constants/pibo'
import useAuth from '../hooks/useAuth'

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const mobilePattern = /^[6-9]\d{9}$/
const pincodePattern = /^\d{6}$/

const createEmptyPlant = () => ({
  id: '',
  plantName: '',
  plantAddress: '',
  state: '',
  city: '',
  pincode: '',
})

const createProductionRow = (plantId = '') => ({
  id: '',
  plantId,
  productName: '',
  quantity: '',
  unit: DEFAULT_CAPACITY_UNIT,
})

const createCapacityValidationRow = (plantId = '') => ({
  id: '',
  plantId,
  machineName: '',
  productionOutputPerHour: '',
  unit: DEFAULT_KG_UNIT,
  powerPerHourKw: '',
  machineWorkingDays: '',
  machineWorkingHoursPerDay: '',
  totalMonthlyCapacityKg: '',
  totalMonthlyCapacityMT: '',
  totalElectricityConsumption: '',
  consentCapacity: '',
  capacityUnit: DEFAULT_WEIGHT_UNIT,
  utilizationPercentage: '',
})

const createCtoDetailRow = (plantId = '') => ({
  id: '',
  plantId,
  capitalInvestmentLakhs: '',
  groundWaterUsage: false,
  consentRequirementStatus: '',
})

const createWaterRow = (plantId = '') => ({
  id: '',
  plantId,
  waterSourceType: WATER_SOURCE_TYPES[0],
  permittedQuantity: '',
  unit: DEFAULT_WATER_UNIT,
})

const createAirRow = (plantId = '') => ({
  id: '',
  plantId,
  parameterName: '',
  permissibleLimit: '',
  unit: '',
})

const createHazardousRow = (plantId = '') => ({
  id: '',
  plantId,
  wasteName: '',
  facilityOrModeOfDisposal: '',
  quantity: '',
  unit: DEFAULT_WEIGHT_UNIT,
})

const createAuthorizationRow = (authorization) => ({
  id: authorization?._id || '',
  plantId: authorization?.plantId || '',
  authorizationType: authorization?.authorizationType || AUTHORIZATION_TYPES[0],
  industryType: authorization?.industryType || '',
  category: authorization?.category || '',
  consentNumber: authorization?.consentNumber || '',
  issueDate: authorization?.issueDate ? authorization.issueDate.slice(0, 10) : '',
  validUpto: authorization?.validUpto ? authorization.validUpto.slice(0, 10) : '',
  plantLocationText: authorization?.plantLocationText || '',
  factoryHeadName: authorization?.factoryHeadName || '',
  factoryHeadContact: authorization?.factoryHeadContact || '',
  factoryHeadEmail: authorization?.factoryHeadEmail || '',
  documentUrl: authorization?.documentUrl || '',
  file: null,
  isUploading: false,
  message: '',
  error: false,
})

const normalizeModuleRows = (rows, fallbackRowFactory, firstPlantId) =>
  rows.length > 0 ? rows : [fallbackRowFactory(firstPlantId)]

const buildPlantMap = (plants) =>
  plants.reduce((result, plant) => {
    result[plant._id || plant.id] = plant
    return result
  }, {})

function SimpleRowEditor({
  title,
  description,
  rows,
  setRows,
  createRow,
  columns,
  plantOptions,
  readOnly,
  onSave,
  saveLabel,
}) {
  const handleRowChange = (index, field, value) => {
    setRows((current) =>
      current.map((row, rowIndex) => (rowIndex === index ? { ...row, [field]: value } : row)),
    )
  }

  const handleAddRow = () => {
    setRows((current) => [...current, createRow(plantOptions[0]?.value || '')])
  }

  const handleRemoveRow = (index) => {
    setRows((current) => current.filter((_, rowIndex) => rowIndex !== index))
  }

  return (
    <Paper sx={{ p: 3, borderRadius: 4 }}>
      <Typography variant="h6" sx={{ mb: 1 }}>
        {title}
      </Typography>
      <Typography variant="body2" sx={{ color: '#475569', mb: 2 }}>
        {description}
      </Typography>

      <TableContainer sx={{ border: '1px solid #cbd5e1', borderRadius: 3 }}>
        <Table size="small">
          <TableHead sx={{ backgroundColor: '#eff6ff' }}>
            <TableRow>
              {columns.map((column) => (
                <TableCell key={column.name}>{column.label}</TableCell>
              ))}
              {!readOnly ? <TableCell>Actions</TableCell> : null}
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.map((row, index) => (
              <TableRow key={row.id || `${title}-${index}`}>
                {columns.map((column) => {
                  if (column.type === 'checkbox') {
                    return (
                      <TableCell key={column.name}>
                        <Checkbox
                          checked={Boolean(row[column.name])}
                          onChange={(event) =>
                            handleRowChange(index, column.name, event.target.checked)
                          }
                          disabled={readOnly}
                        />
                      </TableCell>
                    )
                  }

                  const options =
                    column.options === 'plants' ? plantOptions : Array.isArray(column.options) ? column.options : []

                  return (
                    <TableCell key={column.name} sx={{ minWidth: column.minWidth || 150 }}>
                      <TextField
                        size="small"
                        fullWidth
                        select={column.type === 'select'}
                        type={column.type === 'number' ? 'number' : column.type === 'date' ? 'date' : 'text'}
                        value={row[column.name] ?? ''}
                        onChange={(event) => handleRowChange(index, column.name, event.target.value)}
                        disabled={readOnly || column.disabled}
                        InputLabelProps={column.type === 'date' ? { shrink: true } : undefined}
                      >
                        {column.type === 'select'
                          ? options.map((option) => (
                              <MenuItem
                                key={typeof option === 'string' ? option : option.value}
                                value={typeof option === 'string' ? option : option.value}
                              >
                                {typeof option === 'string' ? option : option.label}
                              </MenuItem>
                            ))
                          : null}
                      </TextField>
                    </TableCell>
                  )
                })}
                {!readOnly ? (
                  <TableCell sx={{ whiteSpace: 'nowrap' }}>
                    <Button
                      color="error"
                      onClick={() => handleRemoveRow(index)}
                      disabled={rows.length === 1}
                    >
                      Remove
                    </Button>
                  </TableCell>
                ) : null}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      <Stack direction="row" justifyContent="space-between" sx={{ mt: 3 }}>
        <Stack direction="row" spacing={1}>
          {!readOnly ? (
            <Button variant="text" onClick={handleAddRow}>
              Add Row
            </Button>
          ) : null}
        </Stack>
        {!readOnly ? (
          <Button variant="contained" onClick={onSave}>
            {saveLabel}
          </Button>
        ) : null}
      </Stack>
    </Paper>
  )
}

function PiboPlantAuthorizationPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const [clientRecord, setClientRecord] = useState(null)
  const [plants, setPlants] = useState([])
  const [authorizations, setAuthorizations] = useState([])
  const [productionCapacities, setProductionCapacities] = useState([])
  const [capacityValidations, setCapacityValidations] = useState([])
  const [ctoAdditionalDetails, setCtoAdditionalDetails] = useState([])
  const [waterConsumption, setWaterConsumption] = useState([])
  const [airEmissions, setAirEmissions] = useState([])
  const [hazardousWaste, setHazardousWaste] = useState([])
  const [status, setStatus] = useState({ type: '', message: '' })
  const [isLoading, setIsLoading] = useState(false)

  const readOnly = user?.role === ROLES.AUDITOR
  const clientId = searchParams.get('clientId') || ''

  const lookupForm = useForm({
    defaultValues: {
      clientId: clientId || '',
    },
  })

  const plantForm = useForm({
    defaultValues: {
      plants: [createEmptyPlant()],
    },
  })

  const { control: plantControl, handleSubmit: handlePlantSubmit, reset: resetPlantForm } = plantForm
  const { fields: plantFields, append, remove, replace } = useFieldArray({
    control: plantControl,
    name: 'plants',
  })

  const plantMap = useMemo(() => buildPlantMap(plants), [plants])
  const plantOptions = useMemo(
    () =>
      plants.map((plant) => ({
        value: plant._id || plant.id,
        label: plant.plantName,
      })),
    [plants],
  )
  const roleLabel = useMemo(() => ROLE_LABELS[user?.role] || '', [user?.role])

  const hydrateModuleData = useCallback((data) => {
    const nextPlants = data.plants || []
    const firstPlantId = nextPlants[0]?._id || nextPlants[0]?.id || ''

    setClientRecord(data.client || null)
    setPlants(nextPlants)
    replace(
      nextPlants.length > 0
        ? nextPlants.map((plant) => ({
            id: plant._id,
            plantName: plant.plantName,
            plantAddress: plant.plantAddress,
            state: plant.state,
            city: plant.city,
            pincode: plant.pincode,
          }))
        : [createEmptyPlant()],
    )
    setAuthorizations((data.authorizations || []).map(createAuthorizationRow))
    setProductionCapacities(
      normalizeModuleRows(
        (data.productionCapacities || []).map((item) => ({
          id: item._id,
          plantId: item.plantId,
          productName: item.productName,
          quantity: item.quantity,
          unit: item.unit,
        })),
        createProductionRow,
        firstPlantId,
      ),
    )
    setCapacityValidations(
      normalizeModuleRows(
        (data.capacityValidations || []).map((item) => ({
          id: item._id,
          plantId: item.plantId,
          machineName: item.machineName,
          productionOutputPerHour: item.productionOutputPerHour ?? '',
          unit: item.unit || DEFAULT_KG_UNIT,
          powerPerHourKw: item.powerPerHourKw ?? '',
          machineWorkingDays: item.machineWorkingDays ?? '',
          machineWorkingHoursPerDay: item.machineWorkingHoursPerDay ?? '',
          totalMonthlyCapacityKg: item.totalMonthlyCapacityKg ?? '',
          totalMonthlyCapacityMT: item.totalMonthlyCapacityMT ?? '',
          totalElectricityConsumption: item.totalElectricityConsumption ?? '',
          consentCapacity: item.consentCapacity ?? '',
          capacityUnit: item.capacityUnit || DEFAULT_WEIGHT_UNIT,
          utilizationPercentage: item.utilizationPercentage ?? '',
        })),
        createCapacityValidationRow,
        firstPlantId,
      ),
    )
    setCtoAdditionalDetails(
      normalizeModuleRows(
        (data.ctoAdditionalDetails || []).map((item) => ({
          id: item._id,
          plantId: item.plantId,
          capitalInvestmentLakhs: item.capitalInvestmentLakhs ?? '',
          groundWaterUsage: Boolean(item.groundWaterUsage),
          consentRequirementStatus: item.consentRequirementStatus || '',
        })),
        createCtoDetailRow,
        firstPlantId,
      ),
    )
    setWaterConsumption(
      normalizeModuleRows(
        (data.waterConsumption || []).map((item) => ({
          id: item._id,
          plantId: item.plantId,
          waterSourceType: item.waterSourceType,
          permittedQuantity: item.permittedQuantity,
          unit: item.unit || DEFAULT_WATER_UNIT,
        })),
        createWaterRow,
        firstPlantId,
      ),
    )
    setAirEmissions(
      normalizeModuleRows(
        (data.airEmissions || []).map((item) => ({
          id: item._id,
          plantId: item.plantId,
          parameterName: item.parameterName,
          permissibleLimit: item.permissibleLimit,
          unit: item.unit || '',
        })),
        createAirRow,
        firstPlantId,
      ),
    )
    setHazardousWaste(
      normalizeModuleRows(
        (data.hazardousWaste || []).map((item) => ({
          id: item._id,
          plantId: item.plantId,
          wasteName: item.wasteName,
          facilityOrModeOfDisposal: item.facilityOrModeOfDisposal,
          quantity: item.quantity,
          unit: item.unit || DEFAULT_WEIGHT_UNIT,
        })),
        createHazardousRow,
        firstPlantId,
      ),
    )
  }, [replace])

  useEffect(() => {
    const loadModule = async () => {
      lookupForm.reset({ clientId })

      if (!clientId) {
        setClientRecord(null)
        setPlants([])
        setAuthorizations([])
        resetPlantForm({ plants: [createEmptyPlant()] })
        return
      }

      setIsLoading(true)
      setStatus({ type: '', message: '' })

      try {
        const { data } = await apiClient.get(`/plants/${clientId}`)
        hydrateModuleData(data)
      } catch (error) {
        setStatus({
          type: 'error',
          message: error.response?.data?.message || 'Unable to load plant authorization module.',
        })
      } finally {
        setIsLoading(false)
      }
    }

    loadModule()
  }, [clientId, hydrateModuleData, lookupForm, resetPlantForm])

  const handleLookupSubmit = lookupForm.handleSubmit((values) => {
    if (!values.clientId.trim()) {
      setStatus({ type: 'error', message: 'Enter a client ID to load the plant authorization module.' })
      return
    }

    setSearchParams({ clientId: values.clientId.trim() })
  })

  const handleSavePlants = handlePlantSubmit(async (values) => {
    if (readOnly) {
      return
    }

    if (!clientId) {
      setStatus({ type: 'error', message: 'Load a PIBO client before creating plant records.' })
      return
    }

    try {
      const payload = {
        clientId,
        plants: values.plants,
      }
      const { data } = await apiClient.post('/plants/create', payload)
      hydrateModuleData(data)
      setStatus({ type: 'success', message: 'Plant locations saved and authorization rows generated.' })
    } catch (error) {
      setStatus({
        type: 'error',
        message: error.response?.data?.message || 'Unable to save plant locations.',
      })
    }
  })

  const saveRows = async ({ endpoint, rows, setRows, successMessage }) => {
    if (readOnly) {
      return
    }

    if (!clientId) {
      setStatus({ type: 'error', message: 'Load a client before saving module data.' })
      return
    }

    const preparedRows = rows.filter((row) =>
      Object.entries(row).some(([key, value]) => !['id'].includes(key) && value !== '' && value !== null && value !== false),
    )

    if (preparedRows.length === 0) {
      setStatus({ type: 'error', message: 'Add at least one valid row before saving.' })
      return
    }

    try {
      const { data } = await apiClient.post(endpoint, {
        clientId,
        items: preparedRows,
      })
      setRows((current) =>
        current.map((row) => {
          const matchedRow = data.items.find(
            (item) =>
              item._id === row.id ||
              (item.plantId === row.plantId &&
                (item.productName === row.productName ||
                  item.machineName === row.machineName ||
                  item.waterSourceType === row.waterSourceType ||
                  item.parameterName === row.parameterName ||
                  item.wasteName === row.wasteName ||
                  item.plantId === row.plantId)),
          )

          return matchedRow ? { ...row, id: matchedRow._id } : row
        }),
      )
      setStatus({ type: 'success', message: successMessage })
    } catch (error) {
      setStatus({
        type: 'error',
        message: error.response?.data?.message || 'Unable to save the current table.',
      })
    }
  }

  const handleAuthorizationChange = (index, field, value) => {
    setAuthorizations((current) =>
      current.map((row, rowIndex) => (rowIndex === index ? { ...row, [field]: value } : row)),
    )
  }

  const handleAuthorizationUpload = async (index) => {
    if (readOnly) {
      return
    }

    const row = authorizations[index]

    if (!row) {
      return
    }

    if (row.factoryHeadEmail && !emailPattern.test(row.factoryHeadEmail)) {
      setStatus({ type: 'error', message: 'Enter a valid factory head email before saving.' })
      return
    }

    if (row.factoryHeadContact && !mobilePattern.test(row.factoryHeadContact)) {
      setStatus({ type: 'error', message: 'Enter a valid 10 digit factory head contact number.' })
      return
    }

    setAuthorizations((current) =>
      current.map((item, rowIndex) =>
        rowIndex === index ? { ...item, isUploading: true, message: '', error: false } : item,
      ),
    )

    try {
      const formData = new FormData()
      formData.append('clientId', clientId)
      formData.append('plantId', row.plantId)
      formData.append('authorizationType', row.authorizationType)
      formData.append('industryType', row.industryType)
      formData.append('category', row.category)
      formData.append('consentNumber', row.consentNumber)
      formData.append('issueDate', row.issueDate)
      formData.append('validUpto', row.validUpto)
      formData.append('plantLocationText', row.plantLocationText)
      formData.append('factoryHeadName', row.factoryHeadName)
      formData.append('factoryHeadContact', row.factoryHeadContact)
      formData.append('factoryHeadEmail', row.factoryHeadEmail)
      if (row.file) {
        formData.append('document', row.file)
      }

      const { data } = await apiClient.post('/plants/authorization/add', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      })

      setAuthorizations((current) =>
        current.map((item, rowIndex) =>
          rowIndex === index
            ? {
                ...item,
                id: data.authorization._id,
                isUploading: false,
                documentUrl: data.authorization.documentUrl || item.documentUrl,
                message: 'Saved successfully.',
                error: false,
              }
            : item,
        ),
      )
      setStatus({ type: 'success', message: `Saved ${row.authorizationType} authorization.` })
    } catch (error) {
      setAuthorizations((current) =>
        current.map((item, rowIndex) =>
          rowIndex === index
            ? {
                ...item,
                isUploading: false,
                message: error.response?.data?.message || 'Unable to save authorization.',
                error: true,
              }
            : item,
        ),
      )
      setStatus({
        type: 'error',
        message: error.response?.data?.message || 'Unable to save authorization entry.',
      })
    }
  }

  const renderPlantStep = () => (
    <Paper sx={{ p: 3, borderRadius: 4 }}>
      <Typography variant="h6" sx={{ mb: 1 }}>
        Plant Location Entry
      </Typography>
      <Typography variant="body2" sx={{ color: '#475569', mb: 2 }}>
        Add one or more plant locations. Saving this step automatically creates `CTE` and `CTO/CCA`
        authorization rows for every plant.
      </Typography>

      <TableContainer sx={{ border: '1px solid #cbd5e1', borderRadius: 3 }}>
        <Table size="small">
          <TableHead sx={{ backgroundColor: '#eff6ff' }}>
            <TableRow>
              <TableCell>Plant Name</TableCell>
              <TableCell>Plant Address</TableCell>
              <TableCell>State</TableCell>
              <TableCell>City</TableCell>
              <TableCell>Pincode</TableCell>
              {!readOnly ? <TableCell>Actions</TableCell> : null}
            </TableRow>
          </TableHead>
          <TableBody>
            {plantFields.map((field, index) => {
              const stateValue = plantForm.watch(`plants.${index}.state`)
              const cities = STATE_CITY_OPTIONS[stateValue] || []

              return (
                <TableRow key={field.id}>
                  <TableCell sx={{ minWidth: 180 }}>
                    <Controller
                      name={`plants.${index}.plantName`}
                      control={plantControl}
                      rules={{ required: 'Plant name is required' }}
                      render={({ field: controllerField, fieldState }) => (
                        <TextField
                          {...controllerField}
                          size="small"
                          fullWidth
                          disabled={readOnly}
                          error={Boolean(fieldState.error)}
                          helperText={fieldState.error?.message}
                        />
                      )}
                    />
                  </TableCell>
                  <TableCell sx={{ minWidth: 220 }}>
                    <Controller
                      name={`plants.${index}.plantAddress`}
                      control={plantControl}
                      rules={{ required: 'Plant address is required' }}
                      render={({ field: controllerField, fieldState }) => (
                        <TextField
                          {...controllerField}
                          size="small"
                          fullWidth
                          disabled={readOnly}
                          error={Boolean(fieldState.error)}
                          helperText={fieldState.error?.message}
                        />
                      )}
                    />
                  </TableCell>
                  <TableCell sx={{ minWidth: 160 }}>
                    <Controller
                      name={`plants.${index}.state`}
                      control={plantControl}
                      rules={{ required: 'State is required' }}
                      render={({ field: controllerField, fieldState }) => (
                        <TextField
                          {...controllerField}
                          select
                          size="small"
                          fullWidth
                          disabled={readOnly}
                          error={Boolean(fieldState.error)}
                          helperText={fieldState.error?.message}
                        >
                          {PIBO_STATES.map((state) => (
                            <MenuItem key={state} value={state}>
                              {state}
                            </MenuItem>
                          ))}
                        </TextField>
                      )}
                    />
                  </TableCell>
                  <TableCell sx={{ minWidth: 160 }}>
                    <Controller
                      name={`plants.${index}.city`}
                      control={plantControl}
                      rules={{ required: 'City is required' }}
                      render={({ field: controllerField, fieldState }) => (
                        <TextField
                          {...controllerField}
                          select
                          size="small"
                          fullWidth
                          disabled={readOnly || cities.length === 0}
                          error={Boolean(fieldState.error)}
                          helperText={fieldState.error?.message || (cities.length === 0 ? 'Select state first' : '')}
                        >
                          {cities.map((city) => (
                            <MenuItem key={city} value={city}>
                              {city}
                            </MenuItem>
                          ))}
                        </TextField>
                      )}
                    />
                  </TableCell>
                  <TableCell sx={{ minWidth: 120 }}>
                    <Controller
                      name={`plants.${index}.pincode`}
                      control={plantControl}
                      rules={{
                        required: 'Pincode is required',
                        pattern: { value: pincodePattern, message: 'Enter a valid 6 digit pincode' },
                      }}
                      render={({ field: controllerField, fieldState }) => (
                        <TextField
                          {...controllerField}
                          size="small"
                          fullWidth
                          disabled={readOnly}
                          error={Boolean(fieldState.error)}
                          helperText={fieldState.error?.message}
                        />
                      )}
                    />
                  </TableCell>
                  {!readOnly ? (
                    <TableCell>
                      <Button color="error" onClick={() => remove(index)} disabled={plantFields.length === 1}>
                        Remove
                      </Button>
                    </TableCell>
                  ) : null}
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </TableContainer>

      <Stack direction="row" justifyContent="space-between" sx={{ mt: 3 }}>
        <Stack direction="row" spacing={1}>
          <Button variant="outlined" component={Link} to={clientId ? `/plastic-waste/pibo/company-basic-info?clientId=${clientId}` : '/plastic-waste/pibo/company-basic-info'}>
            Back To Company Module
          </Button>
          {!readOnly ? (
            <Button variant="text" onClick={() => append(createEmptyPlant())}>
              Add Plant
            </Button>
          ) : null}
        </Stack>
        <Button variant="contained" onClick={handleSavePlants}>
          {readOnly ? 'Next' : 'Save Plants'}
        </Button>
      </Stack>
    </Paper>
  )

  const renderAuthorizationSection = () => (
    <Paper sx={{ p: 3, borderRadius: 4 }}>
      <Typography variant="h6" sx={{ mb: 1 }}>
        Plant Authorization Table
      </Typography>
      <Typography variant="body2" sx={{ color: '#475569', mb: 2 }}>
        Each plant has separate `CTE` and `CTO/CCA` records. Save rows individually and upload the
        relevant certificate for each authorization.
      </Typography>

      <TableContainer sx={{ border: '1px solid #cbd5e1', borderRadius: 3 }}>
        <Table size="small">
          <TableHead sx={{ backgroundColor: '#eff6ff' }}>
            <TableRow>
              <TableCell>Plant Name</TableCell>
              <TableCell>Authorization</TableCell>
              <TableCell>Industry Type</TableCell>
              <TableCell>Category</TableCell>
              <TableCell>Consent Number</TableCell>
              <TableCell>Issue Date</TableCell>
              <TableCell>Valid Upto</TableCell>
              <TableCell>Plant Address</TableCell>
              <TableCell>Factory Head</TableCell>
              <TableCell>Contact</TableCell>
              <TableCell>Email</TableCell>
              <TableCell>Document</TableCell>
              <TableCell>Status</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {authorizations.map((row, index) => (
              <TableRow key={row.id || `${row.plantId}-${row.authorizationType}`}>
                <TableCell>{plantMap[row.plantId]?.plantName || 'Unknown Plant'}</TableCell>
                <TableCell>{row.authorizationType}</TableCell>
                <TableCell sx={{ minWidth: 160 }}>
                  <TextField
                    select
                    size="small"
                    fullWidth
                    value={row.industryType}
                    onChange={(event) => handleAuthorizationChange(index, 'industryType', event.target.value)}
                    disabled={readOnly}
                  >
                    {INDUSTRY_TYPES.map((option) => (
                      <MenuItem key={option} value={option}>
                        {option}
                      </MenuItem>
                    ))}
                  </TextField>
                </TableCell>
                <TableCell sx={{ minWidth: 120 }}>
                  <TextField
                    select
                    size="small"
                    fullWidth
                    value={row.category}
                    onChange={(event) => handleAuthorizationChange(index, 'category', event.target.value)}
                    disabled={readOnly}
                  >
                    {INDUSTRY_CATEGORIES.map((option) => (
                      <MenuItem key={option} value={option}>
                        {option}
                      </MenuItem>
                    ))}
                  </TextField>
                </TableCell>
                <TableCell>
                  <TextField
                    size="small"
                    fullWidth
                    value={row.consentNumber}
                    onChange={(event) => handleAuthorizationChange(index, 'consentNumber', event.target.value)}
                    disabled={readOnly}
                  />
                </TableCell>
                <TableCell>
                  <TextField
                    type="date"
                    size="small"
                    fullWidth
                    value={row.issueDate}
                    onChange={(event) => handleAuthorizationChange(index, 'issueDate', event.target.value)}
                    disabled={readOnly}
                  />
                </TableCell>
                <TableCell>
                  <TextField
                    type="date"
                    size="small"
                    fullWidth
                    value={row.validUpto}
                    onChange={(event) => handleAuthorizationChange(index, 'validUpto', event.target.value)}
                    disabled={readOnly}
                  />
                </TableCell>
                <TableCell>
                  <TextField
                    size="small"
                    fullWidth
                    value={row.plantLocationText}
                    onChange={(event) => handleAuthorizationChange(index, 'plantLocationText', event.target.value)}
                    disabled={readOnly}
                  />
                </TableCell>
                <TableCell>
                  <TextField
                    size="small"
                    fullWidth
                    value={row.factoryHeadName}
                    onChange={(event) => handleAuthorizationChange(index, 'factoryHeadName', event.target.value)}
                    disabled={readOnly}
                  />
                </TableCell>
                <TableCell>
                  <TextField
                    size="small"
                    fullWidth
                    value={row.factoryHeadContact}
                    onChange={(event) => handleAuthorizationChange(index, 'factoryHeadContact', event.target.value)}
                    disabled={readOnly}
                  />
                </TableCell>
                <TableCell>
                  <TextField
                    size="small"
                    fullWidth
                    value={row.factoryHeadEmail}
                    onChange={(event) => handleAuthorizationChange(index, 'factoryHeadEmail', event.target.value)}
                    disabled={readOnly}
                  />
                </TableCell>
                <TableCell sx={{ minWidth: 180 }}>
                  <Stack spacing={1}>
                    {!readOnly ? (
                      <>
                        <Button variant="outlined" component="label">
                          Choose File
                          <input
                            hidden
                            type="file"
                            accept=".pdf,.png,.jpg,.jpeg,.docx"
                            onChange={(event) =>
                              handleAuthorizationChange(index, 'file', event.target.files?.[0] || null)
                            }
                          />
                        </Button>
                        <Button
                          variant="contained"
                          onClick={() => handleAuthorizationUpload(index)}
                          disabled={row.isUploading}
                        >
                          {row.isUploading ? 'Saving...' : 'Save Row'}
                        </Button>
                      </>
                    ) : null}
                    {row.documentUrl ? (
                      <Button href={row.documentUrl} target="_blank" rel="noreferrer" variant="text">
                        View File
                      </Button>
                    ) : null}
                  </Stack>
                </TableCell>
                <TableCell sx={{ minWidth: 160 }}>
                  {row.message ? (
                    <Alert severity={row.error ? 'error' : 'success'}>{row.message}</Alert>
                  ) : (
                    <Typography variant="body2" sx={{ color: '#64748b' }}>
                      {row.documentUrl ? 'Saved' : 'Pending'}
                    </Typography>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      <Typography variant="body2" sx={{ color: '#64748b', mt: 2 }}>
        Save each row to store details and the certificate URL for the selected plant.
      </Typography>
    </Paper>
  )

  return (
    <Box className="page-shell dashboard-page" sx={{ gap: 3 }}>
      <ModuleHeader
        title="PIBO Plant Authorization Module"
        subtitle="Track plant locations, plant-level authorizations, production capacities, and environmental compliance details for Plastic Waste PIBO clients."
        clientCode={clientRecord?.clientCode}
        roleLabel={roleLabel}
        readOnly={readOnly}
      />

      <Paper sx={{ p: 3, borderRadius: 4 }}>
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} alignItems={{ md: 'center' }}>
          <Controller
            name="clientId"
            control={lookupForm.control}
            render={({ field }) => <TextField {...field} label="Client ID" fullWidth />}
          />
          <Button variant="outlined" onClick={handleLookupSubmit}>
            Load Module
          </Button>
          <Button
            variant="text"
            onClick={() => {
              setSearchParams({})
              lookupForm.reset({ clientId: '' })
              navigate('/plastic-waste/pibo/plant-authorizations', { replace: true })
            }}
          >
            Clear
          </Button>
        </Stack>
        <Typography variant="body2" sx={{ color: '#64748b', mt: 2 }}>
          Start from an existing PIBO client. You can open the company onboarding screen from here
          to copy or verify the client ID.
        </Typography>
      </Paper>

      {status.message ? (
        <Alert severity={status.type === 'error' ? 'error' : 'success'}>{status.message}</Alert>
      ) : null}
      {isLoading ? <Alert severity="info">Loading plant authorization data...</Alert> : null}

      {!clientId ? (
        <Paper sx={{ p: 3, borderRadius: 4 }}>
          <Typography variant="h6">Load A PIBO Client</Typography>
          <Typography variant="body2" sx={{ color: '#475569', mt: 1 }}>
            Enter a valid `clientId` or open the company onboarding module first to create a PIBO
            client record.
          </Typography>
          <Button
            variant="contained"
            component={Link}
            to="/plastic-waste/pibo/company-basic-info"
            sx={{ mt: 2 }}
          >
            Open Company Basic Info
          </Button>
        </Paper>
      ) : null}

      {clientId ? renderPlantStep() : null}

      {clientId && plants.length > 0 ? renderAuthorizationSection() : null}

      {clientId && plants.length > 0 ? (
        <SimpleRowEditor
          title="Production Capacity Table"
          description="Capture plant-wise production capacity with product, quantity, and unit."
          rows={productionCapacities}
          setRows={setProductionCapacities}
          createRow={createProductionRow}
          columns={[
            { name: 'plantId', label: 'Plant', type: 'select', options: 'plants', minWidth: 180 },
            { name: 'productName', label: 'Product Name' },
            { name: 'quantity', label: 'Quantity', type: 'number' },
            { name: 'unit', label: 'Unit' },
          ]}
          plantOptions={plantOptions}
          readOnly={readOnly}
          onSave={() =>
            saveRows({
              endpoint: '/plants/production-capacity/add',
              rows: productionCapacities,
              setRows: setProductionCapacities,
              successMessage: 'Production capacity entries saved successfully.',
            })
          }
          saveLabel="Save Production Capacity"
        />
      ) : null}

      {clientId && plants.length > 0 ? (
        <SimpleRowEditor
          title="Capacity Validation Table"
          description="Validate installed capacity against machine output, electricity use, and consent capacity."
          rows={capacityValidations}
          setRows={setCapacityValidations}
          createRow={createCapacityValidationRow}
          columns={[
            { name: 'plantId', label: 'Plant', type: 'select', options: 'plants', minWidth: 180 },
            { name: 'machineName', label: 'Machine Name' },
            { name: 'productionOutputPerHour', label: 'Output / Hr', type: 'number' },
            { name: 'unit', label: 'Unit' },
            { name: 'powerPerHourKw', label: 'Power / Hr (kW)', type: 'number' },
            { name: 'machineWorkingDays', label: 'Working Days', type: 'number' },
            { name: 'machineWorkingHoursPerDay', label: 'Hours / Day', type: 'number' },
            { name: 'totalMonthlyCapacityKg', label: 'Monthly Capacity (kg)', type: 'number' },
            { name: 'totalMonthlyCapacityMT', label: 'Monthly Capacity (MT)', type: 'number' },
            { name: 'totalElectricityConsumption', label: 'Electricity Use', type: 'number' },
            { name: 'consentCapacity', label: 'Consent Capacity', type: 'number' },
            { name: 'capacityUnit', label: 'Capacity Unit' },
            { name: 'utilizationPercentage', label: 'Utilization %', type: 'number' },
          ]}
          plantOptions={plantOptions}
          readOnly={readOnly}
          onSave={() =>
            saveRows({
              endpoint: '/plants/capacity-validation/add',
              rows: capacityValidations,
              setRows: setCapacityValidations,
              successMessage: 'Capacity validation entries saved successfully.',
            })
          }
          saveLabel="Save Capacity Validation"
        />
      ) : null}

      {clientId && plants.length > 0 ? (
        <SimpleRowEditor
          title="CTO / CCA Additional Details"
          description="Capture capital investment, groundwater usage, and consent requirement status for each plant."
          rows={ctoAdditionalDetails}
          setRows={setCtoAdditionalDetails}
          createRow={createCtoDetailRow}
          columns={[
            { name: 'plantId', label: 'Plant', type: 'select', options: 'plants', minWidth: 180 },
            { name: 'capitalInvestmentLakhs', label: 'Capital Investment (Lakhs)', type: 'number' },
            { name: 'groundWaterUsage', label: 'Ground Water Usage', type: 'checkbox' },
            { name: 'consentRequirementStatus', label: 'Consent Requirement Status' },
          ]}
          plantOptions={plantOptions}
          readOnly={readOnly}
          onSave={() =>
            saveRows({
              endpoint: '/plants/cto-additional-details/add',
              rows: ctoAdditionalDetails,
              setRows: setCtoAdditionalDetails,
              successMessage: 'CTO / CCA additional details saved successfully.',
            })
          }
          saveLabel="Save CTO / CCA Details"
        />
      ) : null}

      {clientId && plants.length > 0 ? (
        <SimpleRowEditor
          title="Water Consumption Table"
          description="Track plant-wise water sources and permitted quantities."
          rows={waterConsumption}
          setRows={setWaterConsumption}
          createRow={createWaterRow}
          columns={[
            { name: 'plantId', label: 'Plant', type: 'select', options: 'plants', minWidth: 180 },
            { name: 'waterSourceType', label: 'Water Source', type: 'select', options: WATER_SOURCE_TYPES },
            { name: 'permittedQuantity', label: 'Permitted Quantity', type: 'number' },
            { name: 'unit', label: 'Unit' },
          ]}
          plantOptions={plantOptions}
          readOnly={readOnly}
          onSave={() =>
            saveRows({
              endpoint: '/plants/water-consumption/add',
              rows: waterConsumption,
              setRows: setWaterConsumption,
              successMessage: 'Water consumption entries saved successfully.',
            })
          }
          saveLabel="Save Water Consumption"
        />
      ) : null}

      {clientId && plants.length > 0 ? (
        <SimpleRowEditor
          title="Air Emission Table"
          description="Track air emission parameters and permissible limits per plant."
          rows={airEmissions}
          setRows={setAirEmissions}
          createRow={createAirRow}
          columns={[
            { name: 'plantId', label: 'Plant', type: 'select', options: 'plants', minWidth: 180 },
            { name: 'parameterName', label: 'Parameter Name' },
            { name: 'permissibleLimit', label: 'Permissible Limit', type: 'number' },
            { name: 'unit', label: 'Unit' },
          ]}
          plantOptions={plantOptions}
          readOnly={readOnly}
          onSave={() =>
            saveRows({
              endpoint: '/plants/air-emission/add',
              rows: airEmissions,
              setRows: setAirEmissions,
              successMessage: 'Air emission entries saved successfully.',
            })
          }
          saveLabel="Save Air Emissions"
        />
      ) : null}

      {clientId && plants.length > 0 ? (
        <SimpleRowEditor
          title="Hazardous Waste Table"
          description="Track plant-wise hazardous waste names, disposal mode, and quantities."
          rows={hazardousWaste}
          setRows={setHazardousWaste}
          createRow={createHazardousRow}
          columns={[
            { name: 'plantId', label: 'Plant', type: 'select', options: 'plants', minWidth: 180 },
            { name: 'wasteName', label: 'Waste Name' },
            { name: 'facilityOrModeOfDisposal', label: 'Disposal Mode' },
            { name: 'quantity', label: 'Quantity', type: 'number' },
            { name: 'unit', label: 'Unit' },
          ]}
          plantOptions={plantOptions}
          readOnly={readOnly}
          onSave={() =>
            saveRows({
              endpoint: '/plants/hazardous-waste/add',
              rows: hazardousWaste,
              setRows: setHazardousWaste,
              successMessage: 'Hazardous waste entries saved successfully.',
            })
          }
          saveLabel="Save Hazardous Waste"
        />
      ) : null}
    </Box>
  )
}

export default PiboPlantAuthorizationPage
