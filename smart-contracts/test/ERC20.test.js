const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("ERC20", function () {
  const NAME = "KOIN";
  const SYMBOL = "KNC";
  const SUPPLY = ethers.parseUnits("1000", 18);

  let owner;
  let user;
  let spender;
  let token;

  beforeEach(async () => {
    [owner, user, spender] = await ethers.getSigners();
    const ERC20 = await ethers.getContractFactory("ERC20");
    token = await ERC20.deploy(NAME, SYMBOL, SUPPLY, owner.address);
    await token.waitForDeployment();
  });

  it("mints total supply to owner", async () => {
    expect(await token.totalSupply()).to.equal(SUPPLY);
    expect(await token.balanceOf(owner.address)).to.equal(SUPPLY);
  });

  it("transfers tokens", async () => {
    const amount = ethers.parseUnits("50", 18);
    await expect(token.transfer(user.address, amount))
      .to.emit(token, "Transfer")
      .withArgs(owner.address, user.address, amount);

    expect(await token.balanceOf(owner.address)).to.equal(SUPPLY - amount);
    expect(await token.balanceOf(user.address)).to.equal(amount);
  });

  it("approves and tracks allowance", async () => {
    const allowance = ethers.parseUnits("20", 18);
    await expect(token.approve(spender.address, allowance))
      .to.emit(token, "Approval")
      .withArgs(owner.address, spender.address, allowance);

    expect(await token.allowance(owner.address, spender.address)).to.equal(allowance);
  });

  it("spends allowance with transferFrom", async () => {
    const allowance = ethers.parseUnits("30", 18);
    const spend = ethers.parseUnits("10", 18);

    await token.approve(spender.address, allowance);
    await expect(token.connect(spender).transferFrom(owner.address, user.address, spend))
      .to.emit(token, "Transfer")
      .withArgs(owner.address, user.address, spend);

    expect(await token.balanceOf(user.address)).to.equal(spend);
    expect(await token.allowance(owner.address, spender.address)).to.equal(allowance - spend);
  });

  it("reverts transfer when balance is insufficient", async () => {
    const amt = ethers.parseUnits("1", 18);
    await expect(token.connect(user).transfer(owner.address, amt)).to.be.revertedWith("!Bal");
  });

  it("reverts transferFrom when allowance is insufficient", async () => {
    const amt = ethers.parseUnits("1", 18);
    await expect(token.connect(spender).transferFrom(owner.address, user.address, amt)).to.be.revertedWith("!Alw");
  });
});
