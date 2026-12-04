const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const MOBILE_REGEX = /^[6-9]\d{9}$/
const PINCODE_REGEX = /^\d{6}$/
const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/i
const GST_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[A-Z0-9]{1}Z[A-Z0-9]{1}$/i

const validateEmail = (value) => EMAIL_REGEX.test(String(value || '').trim())
const validateMobile = (value) => MOBILE_REGEX.test(String(value || '').trim())
const validatePincode = (value) => PINCODE_REGEX.test(String(value || '').trim())
const validatePan = (value) => PAN_REGEX.test(String(value || '').trim())
const validateGst = (value) => GST_REGEX.test(String(value || '').trim())

module.exports = {
  validateEmail,
  validateGst,
  validateMobile,
  validatePan,
  validatePincode,
}
