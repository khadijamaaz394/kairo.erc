/* Upload each file in a folder to Pinata using a JWT.
 * Usage:
 *   node scripts/pinata-upload.js ./path/to/files
 * Requires env: PINATA_JWT
 */

const fs = require('fs');
const path = require('path');
const FormData = require('form-data');

const PINATA_JWT = process.env.PINATA_JWT;

async function main() {
  const folder = process.argv[2];
  if (!folder) {
    throw new Error('Provide a folder path, e.g. node scripts/pinata-upload.js ./nft-metadata');
  }
  if (!PINATA_JWT) {
    throw new Error('Set PINATA_JWT in smart-contracts/.env (Pinata JWT from your dashboard).');
  }
  const entries = fs.readdirSync(folder, { withFileTypes: true }).filter((d) => d.isFile());
  if (!entries.length) {
    throw new Error('No files found in folder: ' + folder);
  }

  console.log(`Uploading ${entries.length} file(s) from ${folder} to Pinata...`);
  const results = [];

  for (const entry of entries) {
    const filePath = path.join(folder, entry.name);
    const form = new FormData();
    form.append('file', fs.createReadStream(filePath));
    form.append(
      'pinataMetadata',
      JSON.stringify({
        name: entry.name,
      }),
    );
    const res = await fetch('https://api.pinata.cloud/pinning/pinFileToIPFS', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${PINATA_JWT}`,
        ...form.getHeaders(),
      },
      body: form,
    });
    if (!res.ok) {
      const text = await res.text();
      throw new Error(`Pinata upload failed for ${entry.name}: ${res.status} ${text}`);
    }
    const data = await res.json();
    results.push({ file: entry.name, cid: data.IpfsHash, uri: `ipfs://${data.IpfsHash}` });
    console.log(`✓ ${entry.name} -> ${data.IpfsHash}`);
  }

  console.log('\nUpload complete. URIs:');
  for (const r of results) {
    console.log(`${r.file}: ${r.uri}`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
