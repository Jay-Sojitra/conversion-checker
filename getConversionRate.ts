import { ethers } from 'ethers';

// ERC20 ABI for token info
const ERC20_ABI = [
  'function symbol() view returns (string)',
  'function decimals() view returns (uint8)',
];

interface ConversionResult {
  inputAmount: string;
  outputAmount: string;
  conversionRate: string;
}

/**
 * Get conversion rate from an Arbitrum transaction
 * @param userAddress - The user's wallet address
 * @param txHash - The transaction hash
 * @returns Object containing inputAmount, outputAmount, and conversionRate
 */
export async function getConversionRate(
  userAddress: string,
  txHash: string
): Promise<ConversionResult> {
  // Arbitrum Mainnet RPC
  const ARBITRUM_RPC = 'https://arb1.arbitrum.io/rpc';
  
  // Connect to Arbitrum mainnet
  const provider = new ethers.providers.JsonRpcProvider(ARBITRUM_RPC);

  // Get transaction receipt
  const receipt = await provider.getTransactionReceipt(txHash);
  
  if (!receipt) {
    throw new Error('Transaction not found');
  }

  // ERC20 Transfer event signature
  const transferTopic = '0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef';
  
  let inputToken: { address: string; amount: string } | null = null;
  let outputToken: { address: string; amount: string } | null = null;

  // Parse transfer events
  for (const log of receipt.logs) {
    if (log.topics[0] === transferTopic && log.topics.length === 3) {
      const from = '0x' + log.topics[1].slice(26);
      const to = '0x' + log.topics[2].slice(26);
      const amount = log.data;

      // Check if user is receiving tokens (output)
      if (to.toLowerCase() === userAddress.toLowerCase()) {
        if (!outputToken) {
          outputToken = {
            address: log.address,
            amount: amount,
          };
        }
      }
      
      // Check if user is sending tokens (input)
      if (from.toLowerCase() === userAddress.toLowerCase()) {
        if (!inputToken) {
          inputToken = {
            address: log.address,
            amount: amount,
          };
        }
      }
    }
  }

  if (!inputToken || !outputToken) {
    throw new Error('Could not find token transfers for this address');
  }

  // Get token decimals
  const inputContract = new ethers.Contract(inputToken.address, ERC20_ABI, provider);
  const outputContract = new ethers.Contract(outputToken.address, ERC20_ABI, provider);

  const [inputDecimals, outputDecimals] = await Promise.all([
    inputContract.decimals(),
    outputContract.decimals(),
  ]);

  // Format amounts with proper decimals
  const inputAmount = ethers.utils.formatUnits(inputToken.amount, inputDecimals);
  const outputAmount = ethers.utils.formatUnits(outputToken.amount, outputDecimals);

  // Calculate conversion rate
  const conversionRate = (parseFloat(outputAmount) / parseFloat(inputAmount)).toFixed(6);

  return {
    inputAmount,
    outputAmount,
    conversionRate,
  };
}