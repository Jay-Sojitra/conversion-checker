import { getConversionRate } from './getConversionRate';

async function main() {
  const userAddress = '0x40049FaB24B6115cD36D9Ce64EA35185f8bae810'; // Replace this
  const txHash = '0x6053a6bbc6e756238d7c6abefad9838cbf777d893d4fb895db2fc5de7c84f779';          // Replace this

  console.log('Fetching...');
  
  const result = await getConversionRate(userAddress, txHash);

  console.log('Input Amount:', result.inputAmount);
  console.log('Output Amount:', result.outputAmount);
  console.log('Conversion Rate:', result.conversionRate);
}

main();