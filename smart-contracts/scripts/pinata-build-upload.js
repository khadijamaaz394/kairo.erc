/**
 * Build thirdweb-style metadata from a folder of images and upload both images and JSON to Pinata.
 *
 * Usage:
 *   node scripts/pinata-build-upload.js ./images "Default description" "Oswald Series"
 *
 * Env required:
 *   PINATA_JWT - Pinata JWT token (kept in smart-contracts/.env)
 *
 * What it does:
 *   - For each image file (png/jpg/jpeg/webp/gif) in the folder:
 *       * uploads the image to Pinata (per-file CID)
 *       * builds metadata:
 *           {
 *             name: "<basename>",                    // e.g., oswald-01
 *             description: "<description arg>",      // from CLI arg 2
 *             image: "ipfs://<image_cid>",
 *             attributes: [{ trait_type: "Collection", value: "<collection arg>" }]
 *           }
 *       * uploads metadata JSON to Pinata (per-file CID)
 *   - Prints all metadata URIs (ipfs://<cid>) so you can mint with per-file CIDs.
 */

require('dotenv').config();
const fs = require('fs');
const path = require('path');
const PinataSDK = require('@pinata/sdk');

const PINATA_JWT = process.env.PINATA_JWT;
const pinata = new PinataSDK({ pinataJWTKey: PINATA_JWT });
const IMAGE_EXTS = new Set(['.png', '.jpg', '.jpeg', '.gif', '.webp']);

async function uploadFile(filePath) {
  const readableStreamForFile = fs.createReadStream(filePath);
  const { IpfsHash } = await pinata.pinFileToIPFS(readableStreamForFile, {
    pinataMetadata: { name: path.basename(filePath) },
  });
  return IpfsHash;
}

async function uploadJSON(json, name = 'metadata.json') {
  const { IpfsHash } = await pinata.pinJSONToIPFS(json, {
    pinataMetadata: { name },
  });
  return IpfsHash;
}

async function main() {
  const folder = process.argv[2];
  const description = process.argv[3] || 'Oswald the Octopus';
  const collection = process.argv[4] || 'Oswald Series';

  if (!PINATA_JWT) throw new Error('Set PINATA_JWT in smart-contracts/.env');
  if (!folder) throw new Error('Usage: node scripts/pinata-build-upload.js <images_folder> [description] [collection]');
  if (!fs.existsSync(folder)) throw new Error(`Folder not found: ${folder}`);

  const files = fs
    .readdirSync(folder)
    .filter((f) => IMAGE_EXTS.has(path.extname(f).toLowerCase()))
    .map((f) => path.join(folder, f));

  if (!files.length) throw new Error('No image files found in folder');

  console.log(`Uploading ${files.length} image(s) from ${folder}...`);

  const results = [];
  for (const file of files) {
    const base = path.basename(file, path.extname(file));
    // 1) upload image
    const imageCid = await uploadFile(file);
    const imageUri = `ipfs://${imageCid}`;
    // 2) build metadata (thirdweb-style)
    const metadata = {
      name: base,
      description,
      image: imageUri,
      attributes: [{ trait_type: 'Collection', value: collection }],
    };
    // 3) upload metadata JSON
    const metaCid = await uploadJSON(metadata, `${base}.json`);
    const metaUri = `ipfs://${metaCid}`;
    results.push({ file: base, imageCid, imageUri, metaCid, metaUri });
    console.log(`✓ ${base} -> image ${imageCid}, metadata ${metaCid}`);
  }

  console.log('\nPer-file metadata URIs (use these in mint calls):');
  results.forEach((r) => console.log(`${r.file}: ${r.metaUri}`));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
