import CryptoJS from 'crypto-js';

export const generateQRPayload = (did: string, encryptedData: string, iv: string, authTag: string, encryptedKey: string) => {
  return JSON.stringify({
    did,
    encryptedData,
    iv,
    authTag,
    encryptedKey
  });
};

export const parseQRPayload = (qrData: string) => {
  try {
    return JSON.parse(qrData);
  } catch (error) {
    throw new Error('Invalid QR code format');
  }
};