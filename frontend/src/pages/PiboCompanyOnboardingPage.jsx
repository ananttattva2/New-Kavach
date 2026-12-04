import { useCallback, useEffect, useMemo, useState } from 'react'
import { Controller, useFieldArray, useForm } from 'react-hook-form'
import { useNavigate, useSearchParams } from 'react-router-dom'
import {
  Alert,
  Box,
  Button,
  Checkbox,
  FormControlLabel,
  Grid,
  MenuItem,
  Paper,
  Stack,
  Step,
  StepLabel,
  Stepper,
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
import PiboDocumentTable from '../components/pibo/PiboDocumentTable'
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
import {
  DOCUMENT_TYPES,
  MAJOR_ACTIVITIES,
  MSME_STATUSES,
  PIBO_CATEGORIES,
  PIBO_COMPANY_TYPES,
  PIBO_FINANCIAL_YEARS,
  PIBO_STATES,
  STATE_CITY_OPTIONS,
  STEP_LABELS,
} from '../constants/pibo'
import { ROLE_LABELS, ROLES } from '../constants/roles'
import useAuth from '../hooks/useAuth'

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const mobilePattern = /^[6-9]\d{9}$/
const pincodePattern = /^\d{6}$/
const gstPattern = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[A-Z0-9]{1}Z[A-Z0-9]{1}$/i
const panPattern = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/i

const emptyAddress = {
  addressLine1: '',
  addressLine2: '',
  addressLine3: '',
  state: '',
  city: '',
  pincode: '',
}

const defaultCompanyValues = {
  clientLegalName: '',
  tradeName: '',
  companyGroupName: '',
  companyType: PIBO_COMPANY_TYPES[0],
  financialYear: PIBO_FINANCIAL_YEARS[2],
  piboCategory: PIBO_CATEGORIES[0],
  authorizedPersonName: '',
  authorizedPersonContactNumber: '',
  authorizedPersonEmail: '',
  coordinatingPersonName: '',
  coordinatingPersonContactNumber: '',
  coordinatingPersonEmail: '',
}

const defaultAddressValues = {
  registeredOffice: emptyAddress,
  communicationOffice: emptyAddress,
  sameAsRegisteredAddress: false,
}

const defaultMsmeValues = {
  year: '2025-2026',
  msmeStatus: MSME_STATUSES[0],
  majorActivity: MAJOR_ACTIVITIES[0],
  udyamNumber: '',
  turnover: '',
}

const createEmptyPlant = () => ({
  id: '',
  plantName: '',
  plantAddress: '',
  state: '',
  city: '',
  pincode: '',
})

const createAuthorizationRow = (authorization) => ({
  id: authorization?._id || '',
  plantId: authorization?.plantId || '',
  localPlantIndex: authorization?.localPlantIndex ?? 0,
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

const createProductionRow = (plantId = '', authorizationStage = 'CTE') => ({
  id: '',
  plantId,
  authorizationStage,
  productName: '',
  quantity: '',
  unit: '',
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

const createCtoAdditionalRow = (plantId = '') => ({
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

const normalizeModuleRows = (rows, fallbackFactory, firstPlantId = '') =>
  rows.length > 0 ? rows : [fallbackFactory(firstPlantId)]

function SectionTableEditor({
  title,
  rows,
  setRows,
  createRow,
  columns,
  plantOptions,
  readOnly,
  onSave,
  addLabel = 'Add Row',
  saveLabel = 'Save',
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
    <Paper sx={{ p: 2.5, borderRadius: 3 }}>
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.5 }}>
        <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
          {title}
        </Typography>
        {!readOnly ? (
          <Button size="small" variant="contained" color="warning" onClick={handleAddRow}>
            {addLabel}
          </Button>
        ) : null}
      </Stack>

      <TableContainer sx={{ border: '1px solid #cbd5e1', borderRadius: 3 }}>
        <Table size="small">
          <TableHead sx={{ backgroundColor: '#f8fafc' }}>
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
                          onChange={(event) => handleRowChange(index, column.name, event.target.checked)}
                          disabled={readOnly}
                        />
                      </TableCell>
                    )
                  }

                  const options =
                    column.options === 'plants' ? plantOptions : Array.isArray(column.options) ? column.options : []

                  return (
                    <TableCell key={column.name} sx={{ minWidth: column.minWidth || 140 }}>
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
                          ? options.map((option) => {
                              const value = typeof option === 'string' ? option : option.value
                              const label = typeof option === 'string' ? option : option.label
                              return (
                                <MenuItem key={value} value={value}>
                                  {label}
                                </MenuItem>
                              )
                            })
                          : null}
                      </TextField>
                    </TableCell>
                  )
                })}
                {!readOnly ? (
                  <TableCell sx={{ whiteSpace: 'nowrap' }}>
                    <Button color="error" onClick={() => handleRemoveRow(index)} disabled={rows.length === 1}>
                      Remove
                    </Button>
                  </TableCell>
                ) : null}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      {!readOnly ? (
        <Stack direction="row" justifyContent="flex-end" sx={{ mt: 2 }}>
          <Button variant="contained" onClick={onSave}>
            {saveLabel}
          </Button>
        </Stack>
      ) : null}
    </Paper>
  )
}

const createDocumentRows = () =>
  DOCUMENT_TYPES.map((documentType) => ({
    documentType,
    certificateNumber: '',
    certificateDate: '',
    file: null,
    documentUrl: '',
    isUploading: false,
    message: '',
    error: false,
  }))

const addressesMatch = (first, second) => {
  if (!first || !second) {
    return false
  }

  return (
    first.addressLine1 === second.addressLine1 &&
    first.addressLine2 === second.addressLine2 &&
    first.addressLine3 === second.addressLine3 &&
    first.state === second.state &&
    first.city === second.city &&
    first.pincode === second.pincode
  )
}

function PiboCompanyOnboardingPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const [activeStep, setActiveStep] = useState(0)
  const [clientRecord, setClientRecord] = useState(null)
  const [documents, setDocuments] = useState(createDocumentRows)
  const [authorizations, setAuthorizations] = useState([])
  const [productionCapacities, setProductionCapacities] = useState([])
  const [capacityValidations, setCapacityValidations] = useState([])
  const [ctoAdditionalDetails, setCtoAdditionalDetails] = useState([])
  const [waterConsumption, setWaterConsumption] = useState([])
  const [airEmissions, setAirEmissions] = useState([])
  const [hazardousWaste, setHazardousWaste] = useState([])
  const [plantCountInput, setPlantCountInput] = useState('')
  const [status, setStatus] = useState({ type: '', message: '' })
  const [isLoadingClient, setIsLoadingClient] = useState(false)

  const {
    control: companyControl,
    handleSubmit: handleCompanySubmit,
    reset: resetCompanyForm,
  } = useForm({ defaultValues: defaultCompanyValues })
  const {
    control: addressControl,
    handleSubmit: handleAddressSubmit,
    reset: resetAddressForm,
    watch: watchAddress,
  } = useForm({ defaultValues: defaultAddressValues })
  const {
    control: msmeControl,
    handleSubmit: handleMsmeSubmit,
    reset: resetMsmeForm,
  } = useForm({ defaultValues: defaultMsmeValues })
  const {
    control: plantControl,
    reset: resetPlantForm,
    watch: watchPlants,
  } = useForm({ defaultValues: { plants: [] } })
  const { replace: replacePlants } = useFieldArray({
    control: plantControl,
    name: 'plants',
  })

  const clientId = searchParams.get('clientId') || ''
  const auditMode = searchParams.get('mode') === 'audit'
  const readOnly = user?.role === ROLES.AUDITOR || auditMode
  const registeredState = watchAddress('registeredOffice.state')
  const communicationState = watchAddress('communicationOffice.state')
  const sameAsRegisteredAddress = watchAddress('sameAsRegisteredAddress')
  const watchedPlants = watchPlants('plants')
  const plantValues = useMemo(() => watchedPlants || [], [watchedPlants])
  const registeredCities = STATE_CITY_OPTIONS[registeredState] || []
  const communicationCities = STATE_CITY_OPTIONS[communicationState] || []
  const plantOptions = useMemo(
    () =>
      plantValues.map((plant, index) => ({
        value: plant.id || plant._id || `plant-${index}`,
        label: plant.plantName || `Plant ${index + 1}`,
      })),
    [plantValues],
  )
  const cteAuthorizations = useMemo(
    () =>
      authorizations
        .filter((row) => row.authorizationType === 'CTE')
        .sort((first, second) => first.localPlantIndex - second.localPlantIndex),
    [authorizations],
  )
  const ctoAuthorizations = useMemo(
    () =>
      authorizations
        .filter((row) => row.authorizationType === 'CTO/CCA')
        .sort((first, second) => first.localPlantIndex - second.localPlantIndex),
    [authorizations],
  )
  const cteProductionCapacities = useMemo(
    () =>
      productionCapacities.filter((row) => (row.authorizationStage || 'CTE') === 'CTE'),
    [productionCapacities],
  )
  const ctoProductionCapacities = useMemo(
    () =>
      productionCapacities.filter((row) => (row.authorizationStage || 'CTE') === 'CTO/CCA'),
    [productionCapacities],
  )

  const roleLabel = useMemo(() => ROLE_LABELS[user?.role] || '', [user?.role])

  const updateProductionRows = useCallback((authorizationStage, updater) => {
    setProductionCapacities((current) => {
      const stageRows = current.filter(
        (row) => (row.authorizationStage || 'CTE') === authorizationStage,
      )
      const nextStageRows =
        typeof updater === 'function' ? updater(stageRows) : updater

      return [
        ...current.filter((row) => (row.authorizationStage || 'CTE') !== authorizationStage),
        ...nextStageRows.map((row) => ({
          ...row,
          authorizationStage,
        })),
      ]
    })
  }, [])

  const resetDocumentRows = (fetchedDocuments = []) => {
    setDocuments(
      createDocumentRows().map((row) => {
        const existing = fetchedDocuments.find((item) => item.documentType === row.documentType)

        if (!existing) {
          return row
        }

        return {
          ...row,
          certificateNumber: existing.certificateNumber || '',
          certificateDate: existing.certificateDate ? existing.certificateDate.slice(0, 10) : '',
          documentUrl: existing.documentUrl || '',
        }
      }),
    )
  }

  const hydratePlantModuleData = useCallback((data) => {
    const savedPlants = (data.plants || []).map((plant) => ({
      id: plant._id || plant.id,
      plantName: plant.plantName || '',
      plantAddress: plant.plantAddress || '',
      state: plant.state || '',
      city: plant.city || '',
      pincode: plant.pincode || '',
    }))

    resetPlantForm({
      plants: savedPlants,
    })
    setPlantCountInput(savedPlants.length > 0 ? String(savedPlants.length) : '')
    setAuthorizations(
      (data.authorizations || []).map((authorization) =>
        createAuthorizationRow({
          ...authorization,
          localPlantIndex: savedPlants.findIndex(
            (plant) => (plant.id || plant._id) === String(authorization.plantId || ''),
          ),
        }),
      ),
    )
    setProductionCapacities(() => {
      const savedRows = (data.productionCapacities || []).map((row) => ({
        id: row._id,
        plantId: row.plantId,
        authorizationStage: row.authorizationStage || 'CTE',
        productName: row.productName || '',
        quantity: row.quantity ?? '',
        unit: row.unit || DEFAULT_CAPACITY_UNIT,
      }))

      if (savedRows.length > 0) {
        return savedRows
      }

      return savedPlants.length > 0
        ? [
            createProductionRow(savedPlants[0]?.id || '', 'CTE'),
            createProductionRow(savedPlants[0]?.id || '', 'CTO/CCA'),
          ]
        : [createProductionRow('', 'CTE'), createProductionRow('', 'CTO/CCA')]
    })
    setCapacityValidations(
      normalizeModuleRows(
        (data.capacityValidations || []).map((row) => ({
          id: row._id,
          plantId: row.plantId,
          machineName: row.machineName || '',
          productionOutputPerHour: row.productionOutputPerHour ?? '',
          unit: row.unit || DEFAULT_KG_UNIT,
          powerPerHourKw: row.powerPerHourKw ?? '',
          machineWorkingDays: row.machineWorkingDays ?? '',
          machineWorkingHoursPerDay: row.machineWorkingHoursPerDay ?? '',
          totalMonthlyCapacityKg: row.totalMonthlyCapacityKg ?? '',
          totalMonthlyCapacityMT: row.totalMonthlyCapacityMT ?? '',
          totalElectricityConsumption: row.totalElectricityConsumption ?? '',
          consentCapacity: row.consentCapacity ?? '',
          capacityUnit: row.capacityUnit || DEFAULT_WEIGHT_UNIT,
          utilizationPercentage: row.utilizationPercentage ?? '',
        })),
        createCapacityValidationRow,
        savedPlants[0]?.id || '',
      ),
    )
    setCtoAdditionalDetails(
      normalizeModuleRows(
        (data.ctoAdditionalDetails || []).map((row) => ({
          id: row._id,
          plantId: row.plantId,
          capitalInvestmentLakhs: row.capitalInvestmentLakhs ?? '',
          groundWaterUsage: Boolean(row.groundWaterUsage),
          consentRequirementStatus: row.consentRequirementStatus || '',
        })),
        createCtoAdditionalRow,
        savedPlants[0]?.id || '',
      ),
    )
    setWaterConsumption(
      normalizeModuleRows(
        (data.waterConsumption || []).map((row) => ({
          id: row._id,
          plantId: row.plantId,
          waterSourceType: row.waterSourceType || WATER_SOURCE_TYPES[0],
          permittedQuantity: row.permittedQuantity ?? '',
          unit: row.unit || DEFAULT_WATER_UNIT,
        })),
        createWaterRow,
        savedPlants[0]?.id || '',
      ),
    )
    setAirEmissions(
      normalizeModuleRows(
        (data.airEmissions || []).map((row) => ({
          id: row._id,
          plantId: row.plantId,
          parameterName: row.parameterName || '',
          permissibleLimit: row.permissibleLimit ?? '',
          unit: row.unit || '',
        })),
        createAirRow,
        savedPlants[0]?.id || '',
      ),
    )
    setHazardousWaste(
      normalizeModuleRows(
        (data.hazardousWaste || []).map((row) => ({
          id: row._id,
          plantId: row.plantId,
          wasteName: row.wasteName || '',
          facilityOrModeOfDisposal: row.facilityOrModeOfDisposal || '',
          quantity: row.quantity ?? '',
          unit: row.unit || DEFAULT_WEIGHT_UNIT,
        })),
        createHazardousRow,
        savedPlants[0]?.id || '',
      ),
    )
  }, [resetPlantForm])

  useEffect(() => {
    const loadClient = async () => {
      if (!clientId) {
        setClientRecord(null)
        resetCompanyForm(defaultCompanyValues)
        resetAddressForm(defaultAddressValues)
        resetMsmeForm(defaultMsmeValues)
        resetDocumentRows([])
        resetPlantForm({ plants: [] })
        setPlantCountInput('')
        setAuthorizations([])
        setProductionCapacities([])
        setCapacityValidations([])
        setCtoAdditionalDetails([])
        setWaterConsumption([])
        setAirEmissions([])
        setHazardousWaste([])
        return
      }

      setIsLoadingClient(true)
      setStatus({ type: '', message: '' })

      try {
        const { data } = await apiClient.get(`/pibo/company-basic-info/${clientId}`)
        const { client, addresses, documents: fetchedDocuments, msmeDetails } = data
        const registeredAddress = addresses.find((item) => item.addressType === 'RegisteredOffice')
        const communicationAddress = addresses.find(
          (item) => item.addressType === 'CommunicationOffice',
        )
        const latestMsme = msmeDetails[0]

        setClientRecord(client)
        resetCompanyForm({
          clientLegalName: client.clientLegalName || '',
          tradeName: client.tradeName || '',
          companyGroupName: client.companyGroupName || '',
          companyType: client.companyType || PIBO_COMPANY_TYPES[0],
          financialYear: client.financialYear || PIBO_FINANCIAL_YEARS[2],
          piboCategory: client.piboCategory || PIBO_CATEGORIES[0],
          authorizedPersonName: client.authorizedPersonName || '',
          authorizedPersonContactNumber: client.authorizedPersonContactNumber || '',
          authorizedPersonEmail: client.authorizedPersonEmail || '',
          coordinatingPersonName: client.coordinatingPersonName || '',
          coordinatingPersonContactNumber: client.coordinatingPersonContactNumber || '',
          coordinatingPersonEmail: client.coordinatingPersonEmail || '',
        })
        resetAddressForm({
          sameAsRegisteredAddress: addressesMatch(registeredAddress, communicationAddress),
          registeredOffice: {
            addressLine1: registeredAddress?.addressLine1 || '',
            addressLine2: registeredAddress?.addressLine2 || '',
            addressLine3: registeredAddress?.addressLine3 || '',
            state: registeredAddress?.state || '',
            city: registeredAddress?.city || '',
            pincode: registeredAddress?.pincode || '',
          },
          communicationOffice: {
            addressLine1: communicationAddress?.addressLine1 || '',
            addressLine2: communicationAddress?.addressLine2 || '',
            addressLine3: communicationAddress?.addressLine3 || '',
            state: communicationAddress?.state || '',
            city: communicationAddress?.city || '',
            pincode: communicationAddress?.pincode || '',
          },
        })
        resetMsmeForm({
          year: latestMsme?.year || defaultMsmeValues.year,
          msmeStatus: latestMsme?.msmeStatus || defaultMsmeValues.msmeStatus,
          majorActivity: latestMsme?.majorActivity || defaultMsmeValues.majorActivity,
          udyamNumber: latestMsme?.udyamNumber || '',
          turnover: latestMsme?.turnover || '',
        })
        resetDocumentRows(fetchedDocuments || [])
      } catch (error) {
        setStatus({
          type: 'error',
          message: error.response?.data?.message || 'Unable to load client onboarding data.',
        })
      } finally {
        setIsLoadingClient(false)
      }
    }

    loadClient()
  }, [clientId, resetAddressForm, resetCompanyForm, resetMsmeForm, resetPlantForm])

  useEffect(() => {
    const loadPlantModule = async () => {
      if (!clientId) {
        resetPlantForm({ plants: [] })
        setPlantCountInput('')
        setAuthorizations([])
        setProductionCapacities([])
        setCapacityValidations([])
        setCtoAdditionalDetails([])
        setWaterConsumption([])
        setAirEmissions([])
        setHazardousWaste([])
        return
      }

      try {
        const { data } = await apiClient.get(`/plants/${clientId}`)
        hydratePlantModuleData(data)
      } catch {
        setAuthorizations([])
      }
    }

    loadPlantModule()
  }, [clientId, hydratePlantModuleData, resetPlantForm])

  const handleCreateOrUpdateCompany = handleCompanySubmit(async (values) => {
    if (readOnly) {
      return
    }

    setStatus({ type: '', message: '' })

    try {
      const endpoint = clientId
        ? `/pibo/company-basic-info/update/${clientId}`
        : '/pibo/company-basic-info/create'
      const method = clientId ? 'put' : 'post'
      const { data } = await apiClient[method](endpoint, values)
      const savedClient = data.client

      setClientRecord(savedClient)
      setSearchParams({ clientId: savedClient._id })
      setStatus({
        type: 'success',
        message: clientId
          ? 'Company basic information updated successfully.'
          : 'Company basic information created successfully.',
      })
      setActiveStep(1)
    } catch (error) {
      setStatus({
        type: 'error',
        message: error.response?.data?.message || 'Unable to save company basic information.',
      })
    }
  })

  const handleSaveAddresses = handleAddressSubmit(async (values) => {
    if (readOnly) {
      return
    }

    if (!clientRecord?._id) {
      setStatus({ type: 'error', message: 'Create company basic info before saving addresses.' })
      return
    }

    try {
      await apiClient.post('/pibo/company-address/add', {
        clientId: clientRecord._id,
        registeredOffice: values.registeredOffice,
        communicationOffice: values.communicationOffice,
        sameAsRegisteredAddress: values.sameAsRegisteredAddress,
      })
      setStatus({ type: 'success', message: 'Addresses saved successfully.' })
      setActiveStep(2)
    } catch (error) {
      setStatus({
        type: 'error',
        message: error.response?.data?.message || 'Unable to save addresses.',
      })
    }
  })

  const handleDocumentFieldChange = (documentType, field, value) => {
    setDocuments((current) =>
      current.map((row) => (row.documentType === documentType ? { ...row, [field]: value } : row)),
    )
  }

  const handleDocumentFileChange = (documentType, file) => {
    setDocuments((current) =>
      current.map((row) => (row.documentType === documentType ? { ...row, file } : row)),
    )
  }

  const handleDocumentUpload = async (documentType) => {
    if (readOnly) {
      return
    }

    if (!clientRecord?._id) {
      setStatus({ type: 'error', message: 'Create company basic info before uploading documents.' })
      return
    }

    const row = documents.find((item) => item.documentType === documentType)

    if (!row?.file) {
      setStatus({ type: 'error', message: `Choose a file for ${documentType} before uploading.` })
      return
    }

    if (documentType === 'GST Certificate' && row.certificateNumber && !gstPattern.test(row.certificateNumber)) {
      setStatus({ type: 'error', message: 'Enter a valid GSTIN for GST Certificate.' })
      return
    }

    if (documentType === 'PAN Card' && row.certificateNumber && !panPattern.test(row.certificateNumber)) {
      setStatus({ type: 'error', message: 'Enter a valid PAN for PAN Card.' })
      return
    }

    setDocuments((current) =>
      current.map((item) =>
        item.documentType === documentType
          ? { ...item, isUploading: true, message: '', error: false }
          : item,
      ),
    )

    try {
      const formData = new FormData()
      formData.append('clientId', clientRecord._id)
      formData.append('documentType', row.documentType)
      formData.append('certificateNumber', row.certificateNumber)
      formData.append('certificateDate', row.certificateDate)
      formData.append('document', row.file)

      const { data } = await apiClient.post('/pibo/company-documents/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      })

      setDocuments((current) =>
        current.map((item) =>
          item.documentType === documentType
            ? {
                ...item,
                isUploading: false,
                documentUrl: data.document.documentUrl,
                message: 'Uploaded successfully.',
                error: false,
              }
            : item,
        ),
      )
      setStatus({ type: 'success', message: `${documentType} uploaded successfully.` })
    } catch (error) {
      setDocuments((current) =>
        current.map((item) =>
          item.documentType === documentType
            ? {
                ...item,
                isUploading: false,
                message: error.response?.data?.message || 'Upload failed.',
                error: true,
              }
            : item,
        ),
      )
      setStatus({
        type: 'error',
        message: error.response?.data?.message || `Unable to upload ${documentType}.`,
      })
    }
  }

  const handleSaveMsme = handleMsmeSubmit(async (values) => {
    if (readOnly) {
      return
    }

    if (!clientRecord?._id) {
      setStatus({ type: 'error', message: 'Create company basic info before saving MSME details.' })
      return
    }

    try {
      await apiClient.post('/pibo/company-msme/add', {
        ...values,
        clientId: clientRecord._id,
      })
      setStatus({ type: 'success', message: 'MSME details saved successfully.' })
      setActiveStep(4)
    } catch (error) {
      setStatus({
        type: 'error',
        message: error.response?.data?.message || 'Unable to save MSME details.',
      })
    }
  })

  const handleGeneratePlantRows = () => {
    const count = Number.parseInt(plantCountInput, 10)

    if (!Number.isInteger(count) || count <= 0) {
      setStatus({ type: 'error', message: 'Enter a valid number of plant locations before generating rows.' })
      return
    }

    if (count > 25) {
      setStatus({ type: 'error', message: 'You can generate up to 25 plant rows at a time.' })
      return
    }

    const nextRows = Array.from({ length: count }, (_, index) =>
      plantValues[index]
        ? {
            ...createEmptyPlant(),
            ...plantValues[index],
          }
        : createEmptyPlant(),
    )

    replacePlants(nextRows)
    setAuthorizations(
      nextRows.flatMap((_, index) =>
        AUTHORIZATION_TYPES.map((authorizationType) =>
          createAuthorizationRow({
            authorizationType,
            localPlantIndex: index,
          }),
        ),
      ),
    )
    setProductionCapacities([
      createProductionRow(nextRows[0]?.id || 'plant-0', 'CTE'),
      createProductionRow(nextRows[0]?.id || 'plant-0', 'CTO/CCA'),
    ])
    setCapacityValidations([createCapacityValidationRow(nextRows[0]?.id || '')])
    setCtoAdditionalDetails([createCtoAdditionalRow(nextRows[0]?.id || '')])
    setWaterConsumption([createWaterRow(nextRows[0]?.id || '')])
    setAirEmissions([createAirRow(nextRows[0]?.id || '')])
    setHazardousWaste([createHazardousRow(nextRows[0]?.id || '')])
    setStatus({ type: 'success', message: `Generated ${count} plant location row${count > 1 ? 's' : ''}.` })
  }

  const handlePlantFieldChange = (index, field, value) => {
    const nextPlants = plantValues.map((plant, plantIndex) =>
      plantIndex === index ? { ...plant, [field]: value } : plant,
    )
    replacePlants(nextPlants)
  }

  const resolvePlantId = (value, savedPlants) => {
    if (!value) {
      return ''
    }

    if (savedPlants.some((plant) => plant.id === value || plant._id === value)) {
      return value
    }

    const match = /^plant-(\d+)$/.exec(value)
    if (match) {
      return savedPlants[Number(match[1])]?.id || savedPlants[Number(match[1])]?._id || ''
    }

    return value
  }

  const ensurePlantsSynced = async () => {
    if (!clientRecord?._id) {
      throw new Error('Create company basic info before saving plant-driven tables.')
    }

    if (plantValues.length === 0) {
      throw new Error('Enter the number of plant locations and generate the required tables first.')
    }

    const invalidPlant = plantValues.find(
      (plant) => !plant.plantName || !plant.plantAddress || !plant.state || !plant.city || !plant.pincode,
    )

    if (invalidPlant) {
      throw new Error('Fill all plant details before saving these tables.')
    }

    const { data } = await apiClient.post('/plants/create', {
      clientId: clientRecord._id,
      plants: plantValues,
    })

    const savedPlants = (data.plants || []).map((plant) => ({
      id: plant._id || plant.id,
      plantName: plant.plantName || '',
      plantAddress: plant.plantAddress || '',
      state: plant.state || '',
      city: plant.city || '',
      pincode: plant.pincode || '',
    }))

    resetPlantForm({ plants: savedPlants })

    return savedPlants
  }

  const handleAuthorizationChange = (authorizationType, localPlantIndex, field, value) => {
    setAuthorizations((current) =>
      current.map((row) =>
        row.authorizationType === authorizationType && row.localPlantIndex === localPlantIndex
          ? { ...row, [field]: value }
          : row,
      ),
    )
  }

  const saveRows = async ({
    rows,
    endpoint,
    setRows,
    successMessage,
    matchKeys = [],
    requiredKeys = [],
  }) => {
    if (readOnly) {
      return
    }

    try {
      const savedPlants = await ensurePlantsSynced()
      const isPresent = (value) => value !== '' && value !== null && value !== undefined && value !== false
      const preparedRows = rows
        .map((row) => ({
          ...row,
          plantId: resolvePlantId(row.plantId, savedPlants),
        }))
        .filter((row) => {
          if (requiredKeys.length > 0) {
            return requiredKeys.every((key) => isPresent(row[key]))
          }

          return Object.entries(row).some(([key, value]) => !['id'].includes(key) && isPresent(value))
        })

      if (preparedRows.length === 0) {
        setStatus({ type: 'error', message: 'Add at least one valid row before saving.' })
        return
      }

      const { data } = await apiClient.post(endpoint, {
        clientId: clientRecord._id,
        items: preparedRows,
      })

      setRows((current) =>
        current.map((row) => {
          const resolvedPlantId = resolvePlantId(row.plantId, savedPlants)
          const matched = data.items.find(
            (item) =>
              item._id === row.id ||
              (String(item.plantId) === String(resolvedPlantId) &&
                matchKeys.every(
                  (key) => String(item[key] ?? '') === String(row[key] ?? ''),
                )),
          )

          return matched ? { ...row, id: matched._id, plantId: resolvedPlantId } : row
        }),
      )

      setStatus({ type: 'success', message: successMessage })
    } catch (error) {
      setStatus({
        type: 'error',
        message: error.response?.data?.message || error.message || 'Unable to save the current table.',
      })
    }
  }

  const handleAuthorizationUpload = async (authorizationType, localPlantIndex) => {
    if (readOnly) {
      return
    }

    if (!clientRecord?._id) {
      setStatus({ type: 'error', message: 'Create company basic info before saving authorizations.' })
      return
    }

    const row = authorizations.find(
      (item) => item.authorizationType === authorizationType && item.localPlantIndex === localPlantIndex,
    )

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
      current.map((item) =>
        item.authorizationType === authorizationType && item.localPlantIndex === localPlantIndex
          ? { ...item, isUploading: true, message: '', error: false }
          : item,
      ),
    )

    try {
      const savedPlants = await ensurePlantsSynced()
      const currentPlant = savedPlants[localPlantIndex]
      const formData = new FormData()
      formData.append('clientId', clientRecord._id)
      formData.append('plantId', currentPlant?.id || currentPlant?._id || '')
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
        current.map((item) =>
          item.authorizationType === authorizationType && item.localPlantIndex === localPlantIndex
            ? {
                ...item,
                id: data.authorization._id,
                plantId: currentPlant?.id || currentPlant?._id || item.plantId,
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
        current.map((item) =>
          item.authorizationType === authorizationType && item.localPlantIndex === localPlantIndex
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

  const renderAuthorizationSection = (title, rows, authorizationType) => (
    <Paper sx={{ p: 2.5, borderRadius: 3 }}>
      <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 1.5 }}>
        {title}
      </Typography>
      <TableContainer sx={{ border: '1px solid #cbd5e1', borderRadius: 3 }}>
        <Table size="small">
          <TableHead sx={{ backgroundColor: '#f8fafc' }}>
            <TableRow>
              <TableCell>Plant</TableCell>
              <TableCell>Industry Type</TableCell>
              <TableCell>Category</TableCell>
              <TableCell>Consent Number</TableCell>
              <TableCell>Issue Date</TableCell>
              <TableCell>Valid Upto</TableCell>
              <TableCell>Plant Location</TableCell>
              <TableCell>Factory Head Name</TableCell>
              <TableCell>Factory Head Contact</TableCell>
              <TableCell>Factory Head Email</TableCell>
              <TableCell>Document</TableCell>
              <TableCell>Status</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.map((row) => {
              const plant = plantValues[row.localPlantIndex]
              const plantLabel = plant?.plantName || `Plant ${row.localPlantIndex + 1}`

              return (
                <TableRow key={row.id || `${authorizationType}-${row.localPlantIndex}`}>
                  <TableCell sx={{ fontWeight: 600, minWidth: 140 }}>{plantLabel}</TableCell>
                  <TableCell sx={{ minWidth: 180 }}>
                    <TextField
                      select
                      size="small"
                      fullWidth
                      value={row.industryType}
                      onChange={(event) =>
                        handleAuthorizationChange(
                          authorizationType,
                          row.localPlantIndex,
                          'industryType',
                          event.target.value,
                        )
                      }
                      disabled={readOnly}
                    >
                      {INDUSTRY_TYPES.map((option) => (
                        <MenuItem key={option} value={option}>
                          {option}
                        </MenuItem>
                      ))}
                    </TextField>
                  </TableCell>
                  <TableCell sx={{ minWidth: 140 }}>
                    <TextField
                      select
                      size="small"
                      fullWidth
                      value={row.category}
                      onChange={(event) =>
                        handleAuthorizationChange(
                          authorizationType,
                          row.localPlantIndex,
                          'category',
                          event.target.value,
                        )
                      }
                      disabled={readOnly}
                    >
                      {INDUSTRY_CATEGORIES.map((option) => (
                        <MenuItem key={option} value={option}>
                          {option}
                        </MenuItem>
                      ))}
                    </TextField>
                  </TableCell>
                  <TableCell sx={{ minWidth: 150 }}>
                    <TextField
                      size="small"
                      fullWidth
                      value={row.consentNumber}
                      onChange={(event) =>
                        handleAuthorizationChange(
                          authorizationType,
                          row.localPlantIndex,
                          'consentNumber',
                          event.target.value,
                        )
                      }
                      disabled={readOnly}
                    />
                  </TableCell>
                  <TableCell sx={{ minWidth: 150 }}>
                    <TextField
                      type="date"
                      size="small"
                      fullWidth
                      value={row.issueDate}
                      onChange={(event) =>
                        handleAuthorizationChange(
                          authorizationType,
                          row.localPlantIndex,
                          'issueDate',
                          event.target.value,
                        )
                      }
                      disabled={readOnly}
                      InputLabelProps={{ shrink: true }}
                    />
                  </TableCell>
                  <TableCell sx={{ minWidth: 150 }}>
                    <TextField
                      type="date"
                      size="small"
                      fullWidth
                      value={row.validUpto}
                      onChange={(event) =>
                        handleAuthorizationChange(
                          authorizationType,
                          row.localPlantIndex,
                          'validUpto',
                          event.target.value,
                        )
                      }
                      disabled={readOnly}
                      InputLabelProps={{ shrink: true }}
                    />
                  </TableCell>
                  <TableCell sx={{ minWidth: 220 }}>
                    <TextField
                      size="small"
                      fullWidth
                      value={row.plantLocationText}
                      onChange={(event) =>
                        handleAuthorizationChange(
                          authorizationType,
                          row.localPlantIndex,
                          'plantLocationText',
                          event.target.value,
                        )
                      }
                      disabled={readOnly}
                    />
                  </TableCell>
                  <TableCell sx={{ minWidth: 180 }}>
                    <TextField
                      size="small"
                      fullWidth
                      value={row.factoryHeadName}
                      onChange={(event) =>
                        handleAuthorizationChange(
                          authorizationType,
                          row.localPlantIndex,
                          'factoryHeadName',
                          event.target.value,
                        )
                      }
                      disabled={readOnly}
                    />
                  </TableCell>
                  <TableCell sx={{ minWidth: 180 }}>
                    <TextField
                      size="small"
                      fullWidth
                      value={row.factoryHeadContact}
                      onChange={(event) =>
                        handleAuthorizationChange(
                          authorizationType,
                          row.localPlantIndex,
                          'factoryHeadContact',
                          event.target.value,
                        )
                      }
                      disabled={readOnly}
                    />
                  </TableCell>
                  <TableCell sx={{ minWidth: 220 }}>
                    <TextField
                      size="small"
                      fullWidth
                      value={row.factoryHeadEmail}
                      onChange={(event) =>
                        handleAuthorizationChange(
                          authorizationType,
                          row.localPlantIndex,
                          'factoryHeadEmail',
                          event.target.value,
                        )
                      }
                      disabled={readOnly}
                    />
                  </TableCell>
                  <TableCell sx={{ minWidth: 190 }}>
                    <Stack spacing={1}>
                      {!readOnly ? (
                        <>
                          <Button variant="outlined" component="label">
                            Choose File
                            <input
                              hidden
                              type="file"
                              accept=".pdf,.png,.jpg,.jpeg,.doc,.docx"
                              onChange={(event) =>
                                handleAuthorizationChange(
                                  authorizationType,
                                  row.localPlantIndex,
                                  'file',
                                  event.target.files?.[0] || null,
                                )
                              }
                            />
                          </Button>
                          <Button
                            variant="contained"
                            onClick={() =>
                              handleAuthorizationUpload(authorizationType, row.localPlantIndex)
                            }
                            disabled={row.isUploading}
                          >
                            {row.isUploading ? 'Saving...' : 'Save Row'}
                          </Button>
                        </>
                      ) : null}
                      {row.documentUrl ? (
                        <Button href={row.documentUrl} target="_blank" rel="noreferrer">
                          View File
                        </Button>
                      ) : null}
                    </Stack>
                  </TableCell>
                  <TableCell sx={{ minWidth: 180 }}>
                    {row.message ? (
                      <Alert severity={row.error ? 'error' : 'success'}>{row.message}</Alert>
                    ) : (
                      <Typography variant="body2" sx={{ color: '#64748b' }}>
                        {row.documentUrl ? 'Saved' : 'Pending'}
                      </Typography>
                    )}
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </TableContainer>
    </Paper>
  )

  const renderAddressFields = (prefix, cities, disabled) => (
    <Grid container spacing={2}>
      {[
        ['addressLine1', 'Address Line 1'],
        ['addressLine2', 'Address Line 2'],
        ['addressLine3', 'Address Line 3'],
      ].map(([fieldKey, label]) => (
        <Grid size={{ xs: 12, md: 4 }} key={fieldKey}>
          <Controller
            name={`${prefix}.${fieldKey}`}
            control={addressControl}
            rules={{
              required: fieldKey === 'addressLine1' ? `${label} is required` : false,
            }}
            render={({ field, fieldState }) => (
              <TextField
                {...field}
                label={label}
                fullWidth
                disabled={disabled}
                error={Boolean(fieldState.error)}
                helperText={fieldState.error?.message}
              />
            )}
          />
        </Grid>
      ))}

      <Grid size={{ xs: 12, md: 4 }}>
        <Controller
          name={`${prefix}.state`}
          control={addressControl}
          rules={{ required: 'State is required' }}
          render={({ field, fieldState }) => (
            <TextField
              {...field}
              select
              label="State"
              fullWidth
              disabled={disabled}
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
      </Grid>

      <Grid size={{ xs: 12, md: 4 }}>
        <Controller
          name={`${prefix}.city`}
          control={addressControl}
          rules={{ required: 'City is required' }}
          render={({ field, fieldState }) => (
            <TextField
              {...field}
              select
              label="City"
              fullWidth
              disabled={disabled || cities.length === 0}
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
      </Grid>

      <Grid size={{ xs: 12, md: 4 }}>
        <Controller
          name={`${prefix}.pincode`}
          control={addressControl}
          rules={{
            required: 'Pincode is required',
            pattern: { value: pincodePattern, message: 'Enter a valid 6 digit pincode' },
          }}
          render={({ field, fieldState }) => (
            <TextField
              {...field}
              label="Pincode"
              fullWidth
              disabled={disabled}
              error={Boolean(fieldState.error)}
              helperText={fieldState.error?.message}
            />
          )}
        />
      </Grid>
    </Grid>
  )

  return (
    <Box className="page-shell dashboard-page" sx={{ gap: 3 }}>
      <ModuleHeader
        title="PIBO Company Basic Info Onboarding"
        subtitle="Create and manage Plastic Waste PIBO client onboarding records with company info, addresses, documents, and MSME details."
        clientCode={clientRecord?.clientCode}
        roleLabel={roleLabel}
        readOnly={readOnly}
      />

      <Paper sx={{ p: 3, borderRadius: 4 }}>
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} alignItems={{ md: 'center' }}>
          <Button variant="outlined" onClick={() => navigate('/plastic-waste/pibo')}>
            Back To PIBO
          </Button>
          <Button variant="outlined" onClick={() => navigate('/plastic-waste/pibo/clients')}>
            Client List
          </Button>
          {!readOnly ? (
            <Button
              variant="text"
              onClick={() => {
                setSearchParams({})
                navigate('/plastic-waste/pibo/company-basic-info', { replace: true })
              }}
            >
              Start New
            </Button>
          ) : null}
        </Stack>
        <Typography variant="body2" sx={{ color: '#64748b', mt: 2 }}>
          Use `Client List` to open existing clients for edit or audit review. `Add Client` should be used only for fresh onboarding.
        </Typography>
      </Paper>

      {auditMode ? (
        <Alert severity="info">
          Audit review mode is active for this client record. Editing is disabled on this screen.
        </Alert>
      ) : null}
      {status.message ? (
        <Alert severity={status.type === 'error' ? 'error' : 'success'}>{status.message}</Alert>
      ) : null}
      {isLoadingClient ? <Alert severity="info">Loading client onboarding data...</Alert> : null}

      <Paper sx={{ p: 3, borderRadius: 4 }}>
        <Stepper activeStep={activeStep} alternativeLabel>
          {STEP_LABELS.map((label) => (
            <Step key={label}>
              <StepLabel>{label}</StepLabel>
            </Step>
          ))}
        </Stepper>
      </Paper>

      {activeStep === 0 ? (
        <Paper sx={{ p: 3, borderRadius: 4 }}>
          <Typography variant="h6" sx={{ mb: 2 }}>
            Company Details
          </Typography>
          <Grid container spacing={2}>
            {[
              ['clientLegalName', 'Client Legal Name'],
              ['tradeName', 'Trade Name'],
              ['companyGroupName', 'Company Group Name'],
              ['authorizedPersonName', 'Authorized Person Name'],
              ['authorizedPersonContactNumber', 'Authorized Person Contact Number'],
              ['authorizedPersonEmail', 'Authorized Person Email'],
              ['coordinatingPersonName', 'Coordinating Person Name'],
              ['coordinatingPersonContactNumber', 'Coordinating Person Contact Number'],
              ['coordinatingPersonEmail', 'Coordinating Person Email'],
            ].map(([name, label]) => (
              <Grid size={{ xs: 12, md: 4 }} key={name}>
                <Controller
                  name={name}
                  control={companyControl}
                  rules={{
                    required: `${label} is required`,
                    ...(name.toLowerCase().includes('email')
                      ? {
                          pattern: {
                            value: emailPattern,
                            message: 'Enter a valid email address',
                          },
                        }
                      : {}),
                    ...(name.toLowerCase().includes('contactnumber')
                      ? {
                          pattern: {
                            value: mobilePattern,
                            message: 'Enter a valid 10 digit mobile number',
                          },
                        }
                      : {}),
                  }}
                  render={({ field, fieldState }) => (
                    <TextField
                      {...field}
                      label={label}
                      fullWidth
                      disabled={readOnly}
                      error={Boolean(fieldState.error)}
                      helperText={fieldState.error?.message}
                    />
                  )}
                />
              </Grid>
            ))}

            <Grid size={{ xs: 12, md: 4 }}>
              <Controller
                name="companyType"
                control={companyControl}
                rules={{ required: 'Company Type is required' }}
                render={({ field, fieldState }) => (
                  <TextField
                    {...field}
                    select
                    label="Company Type"
                    fullWidth
                    disabled={readOnly}
                    error={Boolean(fieldState.error)}
                    helperText={fieldState.error?.message}
                  >
                    {PIBO_COMPANY_TYPES.map((option) => (
                      <MenuItem key={option} value={option}>
                        {option}
                      </MenuItem>
                    ))}
                  </TextField>
                )}
              />
            </Grid>

            <Grid size={{ xs: 12, md: 4 }}>
              <Controller
                name="financialYear"
                control={companyControl}
                rules={{ required: 'Financial Year is required' }}
                render={({ field, fieldState }) => (
                  <TextField
                    {...field}
                    select
                    label="Financial Year"
                    fullWidth
                    disabled={readOnly}
                    error={Boolean(fieldState.error)}
                    helperText={fieldState.error?.message}
                  >
                    {PIBO_FINANCIAL_YEARS.map((option) => (
                      <MenuItem key={option} value={option}>
                        {option}
                      </MenuItem>
                    ))}
                  </TextField>
                )}
              />
            </Grid>

            <Grid size={{ xs: 12, md: 4 }}>
              <Controller
                name="piboCategory"
                control={companyControl}
                rules={{ required: 'PIBO Category is required' }}
                render={({ field, fieldState }) => (
                  <TextField
                    {...field}
                    select
                    label="PIBO Category"
                    fullWidth
                    disabled={readOnly}
                    error={Boolean(fieldState.error)}
                    helperText={fieldState.error?.message}
                  >
                    {PIBO_CATEGORIES.map((option) => (
                      <MenuItem key={option} value={option}>
                        {option}
                      </MenuItem>
                    ))}
                  </TextField>
                )}
              />
            </Grid>
          </Grid>

          <Stack direction="row" justifyContent="flex-end" sx={{ mt: 3 }}>
            <Button
              variant="contained"
              onClick={readOnly ? () => setActiveStep(1) : handleCreateOrUpdateCompany}
            >
              {readOnly ? 'Next' : clientId ? 'Update and Continue' : 'Save and Continue'}
            </Button>
          </Stack>
        </Paper>
      ) : null}

      {activeStep === 1 ? (
        <Paper sx={{ p: 3, borderRadius: 4 }}>
          <Typography variant="h6" sx={{ mb: 2 }}>
            Registered Office Address
          </Typography>
          {renderAddressFields('registeredOffice', registeredCities, readOnly)}

          <Box sx={{ mt: 4 }}>
            <Controller
              name="sameAsRegisteredAddress"
              control={addressControl}
              render={({ field }) => (
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={field.value}
                      onChange={(event) => field.onChange(event.target.checked)}
                      disabled={readOnly}
                    />
                  }
                  label="Communication office same as registered address"
                />
              )}
            />
          </Box>

          <Typography variant="h6" sx={{ mb: 2, mt: 2 }}>
            Communication Office Address
          </Typography>
          {renderAddressFields('communicationOffice', communicationCities, readOnly || sameAsRegisteredAddress)}

          <Stack direction="row" justifyContent="space-between" sx={{ mt: 3 }}>
            <Button variant="outlined" onClick={() => setActiveStep(0)}>
              Back
            </Button>
            <Button
              variant="contained"
              onClick={readOnly ? () => setActiveStep(2) : handleSaveAddresses}
            >
              {readOnly ? 'Next' : 'Save and Continue'}
            </Button>
          </Stack>
        </Paper>
      ) : null}

      {activeStep === 2 ? (
        <Paper sx={{ p: 3, borderRadius: 4 }}>
          <Typography variant="h6" sx={{ mb: 2 }}>
            Company Documents
          </Typography>
          <Typography variant="body2" sx={{ color: '#475569', mb: 2 }}>
            Upload each statutory document and store the certificate metadata with the file URL.
          </Typography>
          <PiboDocumentTable
            rows={documents}
            readOnly={readOnly}
            onFieldChange={handleDocumentFieldChange}
            onFileChange={handleDocumentFileChange}
            onUpload={handleDocumentUpload}
          />
          <Stack direction="row" justifyContent="space-between" sx={{ mt: 3 }}>
            <Button variant="outlined" onClick={() => setActiveStep(1)}>
              Back
            </Button>
            <Button variant="contained" onClick={() => setActiveStep(3)}>
              Continue
            </Button>
          </Stack>
        </Paper>
      ) : null}

      {activeStep === 3 ? (
        <Paper sx={{ p: 3, borderRadius: 4 }}>
          <Typography variant="h6" sx={{ mb: 2 }}>
            MSME Details
          </Typography>
          <Grid container spacing={2}>
            <Grid size={{ xs: 12, md: 4 }}>
              <Controller
                name="year"
                control={msmeControl}
                rules={{ required: 'Year is required' }}
                render={({ field, fieldState }) => (
                  <TextField
                    {...field}
                    select
                    label="Year"
                    fullWidth
                    disabled={readOnly}
                    error={Boolean(fieldState.error)}
                    helperText={fieldState.error?.message}
                  >
                    {['2024-2025', '2025-2026', '2026-2027', '2027-2028'].map((option) => (
                      <MenuItem key={option} value={option}>
                        {option}
                      </MenuItem>
                    ))}
                  </TextField>
                )}
              />
            </Grid>

            <Grid size={{ xs: 12, md: 4 }}>
              <Controller
                name="msmeStatus"
                control={msmeControl}
                rules={{ required: 'MSME Status is required' }}
                render={({ field, fieldState }) => (
                  <TextField
                    {...field}
                    select
                    label="MSME Status"
                    fullWidth
                    disabled={readOnly}
                    error={Boolean(fieldState.error)}
                    helperText={fieldState.error?.message}
                  >
                    {MSME_STATUSES.map((option) => (
                      <MenuItem key={option} value={option}>
                        {option}
                      </MenuItem>
                    ))}
                  </TextField>
                )}
              />
            </Grid>

            <Grid size={{ xs: 12, md: 4 }}>
              <Controller
                name="majorActivity"
                control={msmeControl}
                rules={{ required: 'Major Activity is required' }}
                render={({ field, fieldState }) => (
                  <TextField
                    {...field}
                    select
                    label="Major Activity"
                    fullWidth
                    disabled={readOnly}
                    error={Boolean(fieldState.error)}
                    helperText={fieldState.error?.message}
                  >
                    {MAJOR_ACTIVITIES.map((option) => (
                      <MenuItem key={option} value={option}>
                        {option}
                      </MenuItem>
                    ))}
                  </TextField>
                )}
              />
            </Grid>

            <Grid size={{ xs: 12, md: 6 }}>
              <Controller
                name="udyamNumber"
                control={msmeControl}
                rules={{ required: 'Udyam Number is required' }}
                render={({ field, fieldState }) => (
                  <TextField
                    {...field}
                    label="Udyam Number"
                    fullWidth
                    disabled={readOnly}
                    error={Boolean(fieldState.error)}
                    helperText={fieldState.error?.message}
                  />
                )}
              />
            </Grid>

            <Grid size={{ xs: 12, md: 6 }}>
              <Controller
                name="turnover"
                control={msmeControl}
                render={({ field }) => (
                  <TextField {...field} label="Turnover (Optional)" fullWidth disabled={readOnly} />
                )}
              />
            </Grid>
          </Grid>

          <Stack direction="row" justifyContent="space-between" sx={{ mt: 3 }}>
            <Button variant="outlined" onClick={() => setActiveStep(2)}>
              Back
            </Button>
            <Button
              variant="contained"
              onClick={readOnly ? () => setActiveStep(4) : handleSaveMsme}
            >
              {readOnly ? 'Next' : 'Save MSME Details'}
            </Button>
          </Stack>
        </Paper>
      ) : null}

      {activeStep === 4 ? (
        <Paper sx={{ p: 3, borderRadius: 4 }}>
          <Typography variant="h6" sx={{ mb: 2 }}>
            CTE / CTO/CCA Plant Authorizations
          </Typography>
          <Typography variant="body1" sx={{ color: '#475569', mb: 2 }}>
            Add plant locations here and save them first. The system will automatically create the
            required `CTE` and `CTO/CCA` rows for each plant in the same onboarding flow.
          </Typography>
          <Typography variant="body2" sx={{ color: '#64748b', mb: 3 }}>
            Users stay on this page. No separate plant-authorization page is required during company
            onboarding.
          </Typography>

          <Stack
            direction={{ xs: 'column', md: 'row' }}
            spacing={2}
            alignItems={{ md: 'center' }}
            sx={{ mb: 3 }}
          >
            <TextField
              label="Number Of Plant Locations"
              type="number"
              value={plantCountInput}
              onChange={(event) => setPlantCountInput(event.target.value)}
              disabled={readOnly}
              inputProps={{ min: 1, max: 25 }}
              sx={{ maxWidth: 280 }}
            />
            {!readOnly ? (
              <Button variant="contained" onClick={handleGeneratePlantRows}>
                Generate Plant Rows
              </Button>
            ) : null}
          </Stack>

          <Stack direction="row" justifyContent="space-between" sx={{ mt: 2, mb: 4 }}>
            <Button variant="outlined" onClick={() => setActiveStep(3)}>
              Back
            </Button>
          </Stack>

          {authorizations.length > 0 ? (
            <Stack spacing={3}>
              <Paper sx={{ p: 2.5, borderRadius: 3 }}>
                <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 1.5 }}>
                  Plant Location Details
                </Typography>
                <Typography variant="body2" sx={{ color: '#64748b', mb: 2 }}>
                  Fill plant master details first. These locations are used by all required tables below.
                </Typography>
                <TableContainer sx={{ border: '1px solid #cbd5e1', borderRadius: 3 }}>
                  <Table size="small">
                    <TableHead sx={{ backgroundColor: '#f8fafc' }}>
                      <TableRow>
                        <TableCell>Plant</TableCell>
                        <TableCell>Plant Name</TableCell>
                        <TableCell>Plant Address</TableCell>
                        <TableCell>State</TableCell>
                        <TableCell>City</TableCell>
                        <TableCell>Pincode</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {plantValues.map((plant, index) => {
                        const cities = STATE_CITY_OPTIONS[plant.state] || []

                        return (
                          <TableRow key={plant.id || `plant-row-${index}`}>
                            <TableCell sx={{ fontWeight: 600 }}>{`Plant ${index + 1}`}</TableCell>
                            <TableCell sx={{ minWidth: 180 }}>
                              <TextField
                                size="small"
                                fullWidth
                                value={plant.plantName || ''}
                                onChange={(event) =>
                                  handlePlantFieldChange(index, 'plantName', event.target.value)
                                }
                                disabled={readOnly}
                              />
                            </TableCell>
                            <TableCell sx={{ minWidth: 240 }}>
                              <TextField
                                size="small"
                                fullWidth
                                value={plant.plantAddress || ''}
                                onChange={(event) =>
                                  handlePlantFieldChange(index, 'plantAddress', event.target.value)
                                }
                                disabled={readOnly}
                              />
                            </TableCell>
                            <TableCell sx={{ minWidth: 170 }}>
                              <TextField
                                select
                                size="small"
                                fullWidth
                                value={plant.state || ''}
                                onChange={(event) => {
                                  handlePlantFieldChange(index, 'state', event.target.value)
                                  handlePlantFieldChange(index, 'city', '')
                                }}
                                disabled={readOnly}
                              >
                                {PIBO_STATES.map((option) => (
                                  <MenuItem key={option} value={option}>
                                    {option}
                                  </MenuItem>
                                ))}
                              </TextField>
                            </TableCell>
                            <TableCell sx={{ minWidth: 170 }}>
                              <TextField
                                select
                                size="small"
                                fullWidth
                                value={plant.city || ''}
                                onChange={(event) =>
                                  handlePlantFieldChange(index, 'city', event.target.value)
                                }
                                disabled={readOnly || cities.length === 0}
                              >
                                {cities.map((option) => (
                                  <MenuItem key={option} value={option}>
                                    {option}
                                  </MenuItem>
                                ))}
                              </TextField>
                            </TableCell>
                            <TableCell sx={{ minWidth: 130 }}>
                              <TextField
                                size="small"
                                fullWidth
                                value={plant.pincode || ''}
                                onChange={(event) =>
                                  handlePlantFieldChange(index, 'pincode', event.target.value)
                                }
                                disabled={readOnly}
                              />
                            </TableCell>
                          </TableRow>
                        )
                      })}
                    </TableBody>
                  </Table>
                </TableContainer>
              </Paper>

              {renderAuthorizationSection('CTE Details', cteAuthorizations, 'CTE')}

              <SectionTableEditor
                title="CTE Production Capacity"
                rows={cteProductionCapacities}
                setRows={(updater) => updateProductionRows('CTE', updater)}
                createRow={(plantId) => createProductionRow(plantId, 'CTE')}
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
                    rows: cteProductionCapacities,
                    endpoint: '/plants/production-capacity/add',
                    setRows: (updater) => updateProductionRows('CTE', updater),
                    successMessage: 'CTE production capacity saved successfully.',
                    matchKeys: ['authorizationStage', 'productName'],
                    requiredKeys: ['plantId', 'productName', 'quantity'],
                  })
                }
                addLabel="Add CTE Product"
                saveLabel="Save CTE Capacity"
              />

              {renderAuthorizationSection('CTO/CCA Details', ctoAuthorizations, 'CTO/CCA')}

              <SectionTableEditor
                title="CTO/CCA Products"
                rows={ctoProductionCapacities}
                setRows={(updater) => updateProductionRows('CTO/CCA', updater)}
                createRow={(plantId) => createProductionRow(plantId, 'CTO/CCA')}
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
                    rows: ctoProductionCapacities,
                    endpoint: '/plants/production-capacity/add',
                    setRows: (updater) => updateProductionRows('CTO/CCA', updater),
                    successMessage: 'CTO/CCA products saved successfully.',
                    matchKeys: ['authorizationStage', 'productName'],
                    requiredKeys: ['plantId', 'productName', 'quantity'],
                  })
                }
                addLabel="Add CTO/CCA Product"
                saveLabel="Save CTO/CCA Products"
              />

              <SectionTableEditor
                title="Production Capacity Validation"
                rows={capacityValidations}
                setRows={setCapacityValidations}
                createRow={createCapacityValidationRow}
                columns={[
                  { name: 'plantId', label: 'Plant', type: 'select', options: 'plants', minWidth: 180 },
                  { name: 'machineName', label: 'Machine Name' },
                  { name: 'productionOutputPerHour', label: 'Output / Hour', type: 'number' },
                  { name: 'unit', label: 'Unit', type: 'select', options: [DEFAULT_KG_UNIT] },
                  { name: 'powerPerHourKw', label: 'Power / Hour (kW)', type: 'number' },
                  { name: 'machineWorkingDays', label: 'Working Days', type: 'number' },
                  { name: 'machineWorkingHoursPerDay', label: 'Hours / Day', type: 'number' },
                  { name: 'totalMonthlyCapacityKg', label: 'Monthly Capacity (kg)', type: 'number' },
                  { name: 'totalMonthlyCapacityMT', label: 'Monthly Capacity (MT)', type: 'number' },
                  { name: 'totalElectricityConsumption', label: 'Electricity Consumption', type: 'number' },
                  { name: 'consentCapacity', label: 'Consent Capacity', type: 'number' },
                  {
                    name: 'capacityUnit',
                    label: 'Capacity Unit',
                    type: 'select',
                    options: [DEFAULT_WEIGHT_UNIT],
                  },
                  { name: 'utilizationPercentage', label: 'Utilization %', type: 'number' },
                ]}
                plantOptions={plantOptions}
                readOnly={readOnly}
                onSave={() =>
                  saveRows({
                    rows: capacityValidations,
                    endpoint: '/plants/capacity-validation/add',
                    setRows: setCapacityValidations,
                    successMessage: 'Production capacity validation saved successfully.',
                    matchKeys: ['machineName'],
                  })
                }
                addLabel="Add Validation Row"
                saveLabel="Save Validation"
              />

              <SectionTableEditor
                title="CTO/CCA Additional Details"
                rows={ctoAdditionalDetails}
                setRows={setCtoAdditionalDetails}
                createRow={createCtoAdditionalRow}
                columns={[
                  { name: 'plantId', label: 'Plant', type: 'select', options: 'plants', minWidth: 180 },
                  { name: 'capitalInvestmentLakhs', label: 'Capital Investment (Lakhs)', type: 'number' },
                  { name: 'groundWaterUsage', label: 'Ground Water Usage', type: 'checkbox', minWidth: 120 },
                  { name: 'consentRequirementStatus', label: 'Consent Requirement Status' },
                ]}
                plantOptions={plantOptions}
                readOnly={readOnly}
                onSave={() =>
                  saveRows({
                    rows: ctoAdditionalDetails,
                    endpoint: '/plants/cto-additional-details/add',
                    setRows: setCtoAdditionalDetails,
                    successMessage: 'CTO/CCA additional details saved successfully.',
                    matchKeys: [],
                  })
                }
                addLabel="Add Additional Row"
                saveLabel="Save Additional Details"
              />

              <SectionTableEditor
                title="Water Consumption"
                rows={waterConsumption}
                setRows={setWaterConsumption}
                createRow={createWaterRow}
                columns={[
                  { name: 'plantId', label: 'Plant', type: 'select', options: 'plants', minWidth: 180 },
                  {
                    name: 'waterSourceType',
                    label: 'Water Source Type',
                    type: 'select',
                    options: WATER_SOURCE_TYPES,
                  },
                  { name: 'permittedQuantity', label: 'Permitted Quantity', type: 'number' },
                  { name: 'unit', label: 'Unit', type: 'select', options: [DEFAULT_WATER_UNIT] },
                ]}
                plantOptions={plantOptions}
                readOnly={readOnly}
                onSave={() =>
                  saveRows({
                    rows: waterConsumption,
                    endpoint: '/plants/water-consumption/add',
                    setRows: setWaterConsumption,
                    successMessage: 'Water consumption details saved successfully.',
                    matchKeys: ['waterSourceType'],
                  })
                }
                addLabel="Add Water Row"
                saveLabel="Save Water Details"
              />

              <SectionTableEditor
                title="Air Emission"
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
                    rows: airEmissions,
                    endpoint: '/plants/air-emission/add',
                    setRows: setAirEmissions,
                    successMessage: 'Air emission details saved successfully.',
                    matchKeys: ['parameterName'],
                  })
                }
                addLabel="Add Air Row"
                saveLabel="Save Air Details"
              />

              <SectionTableEditor
                title="Hazardous Waste"
                rows={hazardousWaste}
                setRows={setHazardousWaste}
                createRow={createHazardousRow}
                columns={[
                  { name: 'plantId', label: 'Plant', type: 'select', options: 'plants', minWidth: 180 },
                  { name: 'wasteName', label: 'Waste Name' },
                  { name: 'facilityOrModeOfDisposal', label: 'Facility / Disposal Mode' },
                  { name: 'quantity', label: 'Quantity', type: 'number' },
                  { name: 'unit', label: 'Unit', type: 'select', options: [DEFAULT_WEIGHT_UNIT] },
                ]}
                plantOptions={plantOptions}
                readOnly={readOnly}
                onSave={() =>
                  saveRows({
                    rows: hazardousWaste,
                    endpoint: '/plants/hazardous-waste/add',
                    setRows: setHazardousWaste,
                    successMessage: 'Hazardous waste details saved successfully.',
                    matchKeys: ['wasteName'],
                  })
                }
                addLabel="Add Waste Row"
                saveLabel="Save Waste Details"
              />

              <Typography variant="body2" sx={{ color: '#64748b' }}>
                Each table stays inside company onboarding and saves plant-wise data for the required
                CTE and CTO/CCA flow.
              </Typography>
            </Stack>
          ) : (
            <Alert severity="info">
              Save at least one plant location to generate the required `CTE` and `CTO/CCA`
              authorization rows below.
            </Alert>
          )}
        </Paper>
      ) : null}
    </Box>
  )
}

export default PiboCompanyOnboardingPage
