const hre = require('hardhat');

async function main() {
  const [deployer] = await hre.ethers.getSigners();
  console.log('Deploying with:', deployer.address);

  // ERC20
  const owner = '0xdd4f24b59a10d3f20f536d3d583c8660e233732f';

  const ERC20 = await hre.ethers.getContractFactory('ERC20');
  const erc20 = await ERC20.deploy('KOIN', 'KNC', hre.ethers.parseUnits('1000000', 18n), owner);
  await erc20.waitForDeployment();
  console.log('ERC20 deployed to:', await erc20.getAddress());

  // ERC721
  const ERC721 = await hre.ethers.getContractFactory('ERC721');
  const erc721 = await ERC721.deploy('KOIN721', 'KNC721', owner);
  await erc721.waitForDeployment();
  console.log('ERC721 deployed to:', await erc721.getAddress());

  // ERC1155
  const ERC1155 = await hre.ethers.getContractFactory('ERC1155');
  const erc1155 = await ERC1155.deploy('KOIN1155', 'KNC1155', owner);
  await erc1155.waitForDeployment();
  console.log('ERC1155 deployed to:', await erc1155.getAddress());
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
