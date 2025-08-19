// utils/crypto.js
const crypto = require("crypto");

function generateKeys() {
  const { publicKey, privateKey } = crypto.generateKeyPairSync("rsa", {
    modulusLength: 2048,
    publicKeyEncoding: { type: "pkcs1", format: "pem" },
    privateKeyEncoding: { type: "pkcs1", format: "pem" },
  });
  return { publicKey, privateKey };
}

function encryptMessage(message, publicKey) {
  const buffer = Buffer.from(message || "", "utf8");
  return crypto.publicEncrypt(publicKey, buffer).toString("base64");
}

function decryptMessage(encryptedMessage, privateKey) {
  const buffer = Buffer.from(encryptedMessage, "base64");
  return crypto.privateDecrypt(privateKey, buffer).toString("utf8");
}

module.exports = { generateKeys, encryptMessage, decryptMessage };
