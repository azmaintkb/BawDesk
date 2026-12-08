require("@nomicfoundation/hardhat-toolbox");
require("dotenv").config();

const DEPLOYER_KEY = process.env.DEPLOYER_PRIVATE_KEY
  ? [process.env.DEPLOYER_PRIVATE_KEY]
  : [];

const BSC_RPC = process.env.BSC_RPC_URL || "https://bsc-rpc.publicnode.com";
const BSC_TESTNET_RPC =
  process.env.BSC_TESTNET_RPC_URL ||
  "https://data-seed-prebsc-1-s1.bnbchain.org:8545";

/** @type import('hardhat/config').HardhatUserConfig */
module.exports = {
  solidity: {
    compilers: [
      {
        version: "0.8.24",
        settings: {
          optimizer: {
            enabled: true,
            runs: 200,
          },
          viaIR: true,
          evmVersion: "paris",
        },
      },
    ],
  },
  networks: {
    hardhat: {
      chainId: process.env.FORK_BSC === "true" ? 56 : 31337,
      chains: {
        56: {
          hardforkHistory: {
            shanghai: 0,
          },
        },
      },
      forking:
        process.env.FORK_BSC === "true"
          ? {
              url: BSC_RPC,
              enabled: true,
            }
          : undefined,
    },
    bscTestnet: {
      url: BSC_TESTNET_RPC,
      chainId: 97,
      accounts: DEPLOYER_KEY,
    },
    bscMainnet: {
      url: BSC_RPC,
      chainId: 56,
      accounts: DEPLOYER_KEY,
    },
  },
  paths: {
    sources: "./contracts",
    tests: "./test",
    cache: "./cache",
    artifacts: "./artifacts",
  },
};
