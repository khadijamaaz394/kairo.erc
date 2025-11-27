require('dotenv').config();
const express = require('express');
const multer = require('multer');
const FormData = require('form-data');
const cors = require('cors');

const PORT = process.env.UPLOAD_API_PORT || 5000;
const PINATA_JWT = process.env.PINATA_JWT;
const ALCHEMY_API_KEY = process.env.ALCHEMY_API_KEY || process.env.VITE_ALCHEMY_API_KEY;

if (!PINATA_JWT) {
  console.warn('PINATA_JWT missing in smart-contracts/.env; uploads will fail until set.');
}

const app = express();
const upload = multer({ storage: multer.memoryStorage() });

app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use((req, _res, next) => {
  console.log(`[api] ${req.method} ${req.url}`);
  next();
});

app.get('/health', (_, res) => res.json({ ok: true }));

app.post('/upload-file', upload.single('file'), async (req, res) => {
  if (!PINATA_JWT) return res.status(500).json({ error: 'PINATA_JWT missing' });
  if (!req.file) return res.status(400).json({ error: 'file missing' });
  try {
    const data = new FormData();
    data.append('file', req.file.buffer, req.file.originalname);
    const r = await fetch('https://api.pinata.cloud/pinning/pinFileToIPFS', {
      method: 'POST',
      headers: { Authorization: `Bearer ${PINATA_JWT}`, ...data.getHeaders() },
      body: data,
    });
    const json = await r.json();
    if (!r.ok) throw new Error(json.error || json.message || 'pinFile failed');
    res.json({ uri: `ipfs://${json.IpfsHash}`, ...json });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/upload-metadata', async (req, res) => {
  if (!PINATA_JWT) return res.status(500).json({ error: 'PINATA_JWT missing' });
  if (!req.body || Object.keys(req.body).length === 0) return res.status(400).json({ error: 'metadata missing' });
  try {
    const r = await fetch('https://api.pinata.cloud/pinning/pinJSONToIPFS', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${PINATA_JWT}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(req.body),
    });
    const json = await r.json();
    if (!r.ok) throw new Error(json.error || json.message || 'pinJSON failed');
    res.json({ uri: `ipfs://${json.IpfsHash}`, ...json });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/alchemy/token-balances', async (req, res) => {
  if (!ALCHEMY_API_KEY) return res.status(500).json({ error: 'ALCHEMY_API_KEY missing' });
  const { address } = req.query;
  if (!address) return res.status(400).json({ error: 'address missing' });
  try {
    const url = `https://eth-sepolia.g.alchemy.com/v2/${ALCHEMY_API_KEY}`;
    const r = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: 1,
        jsonrpc: '2.0',
        method: 'alchemy_getTokenBalances',
        params: [address],
      }),
    });
    const text = await r.text();
    let json;
    try {
      json = text ? JSON.parse(text) : {};
    } catch {
      return res.status(500).json({ error: `Alchemy parse failed`, body: text });
    }
    if (!r.ok) return res.status(r.status).json(json);
    res.json(json.result || json);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/alchemy/nfts', async (req, res) => {
  if (!ALCHEMY_API_KEY) return res.status(500).json({ error: 'ALCHEMY_API_KEY missing' });
  const { owner } = req.query;
  if (!owner) return res.status(400).json({ error: 'owner missing' });
  try {
    const url = `https://eth-sepolia.g.alchemy.com/nft/v3/${ALCHEMY_API_KEY}/getNFTsForOwner?owner=${owner}`;
    const r = await fetch(url);
    const text = await r.text();
    let json;
    try {
      json = text ? JSON.parse(text) : {};
    } catch {
      return res.status(500).json({ error: `Alchemy parse failed`, body: text });
    }
    if (!r.ok) return res.status(r.status).json(json);
    res.json(json);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`Upload API running on http://localhost:${PORT}`);
});
