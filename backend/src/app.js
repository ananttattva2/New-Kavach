const cors = require('cors')
const express = require('express')
const rateLimit = require('express-rate-limit')
const cookieParser = require('cookie-parser')
const helmet = require('helmet')
const morgan = require('morgan')
const { env } = require('./config/env')
const authRoutes = require('./routes/authRoutes')
const plantRoutes = require('./routes/plantRoutes')
const piboRoutes = require('./routes/piboRoutes')
const userRoutes = require('./routes/userRoutes')
const ApiError = require('./utils/ApiError')
const { errorHandler } = require('./middleware/errorMiddleware')

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message: 'Too many authentication attempts. Please try again later.',
  },
})

const app = express()

app.set('trust proxy', 1)
app.use(helmet())
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || env.clientUrl.includes(origin)) {
        return callback(null, true)
      }

      return callback(new Error('Not allowed by CORS'))
    },
    credentials: true,
  }),
)
app.use(express.json())
app.use(express.urlencoded({ extended: true }))
app.use(cookieParser())
app.use(morgan(env.isProduction ? 'combined' : 'dev'))

app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    service: 'EPR Kavach API',
  })
})

app.use('/api/v1/auth', authLimiter, authRoutes)
app.use('/api/v1/users', userRoutes)
app.use('/api/v1/plants', plantRoutes)
app.use('/api/plants', plantRoutes)
app.use('/api/v1/pibo', piboRoutes)
app.use('/api/pibo', piboRoutes)

app.use((req, res, next) => {
  next(new ApiError(404, `Route not found: ${req.originalUrl}`))
})

app.use(errorHandler)

module.exports = app
