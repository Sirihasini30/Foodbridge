const crypto = require('crypto');
const QRCode = require('qrcode');

/**
 * Generates an opaque, cryptographically random QR verification token
 * so no sensitive database IDs or user PII are embedded in the QR payload.
 */
function generateSecureQrToken() {
  return `FBQR-${crypto.randomBytes(16).toString('hex').toUpperCase()}`;
}

async function generateQrDataUrl(qrToken) {
  const payload = JSON.stringify({
    app: 'FoodBridge',
    token: qrToken,
    v: 1,
  });
  return QRCode.toDataURL(payload, {
    errorCorrectionLevel: 'M',
    margin: 2,
    width: 280,
    color: {
      dark: '#14532d',
      light: '#ffffff',
    },
  });
}

function extractTokenFromScan(rawScan) {
  if (!rawScan || typeof rawScan !== 'string') return '';
  const trimmed = rawScan.trim();
  if (trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed);
      if (parsed && typeof parsed.token === 'string') {
        return parsed.token.trim();
      }
    } catch {
      return trimmed;
    }
  }
  return trimmed;
}

module.exports = { generateSecureQrToken, generateQrDataUrl, extractTokenFromScan };
