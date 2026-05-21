import { connect, keyStores, WalletConnection } from "near-api-js";

export const initWalletConnection = async () => {

  const keyStore = new keyStores.BrowserLocalStorageKeyStore();

  const config = {
    networkId: 'mainnet',
    nodeUrl: 'https://free.rpc.fastnear.com',
    walletUrl: 'https://wallet.near.org',
    helperUrl: 'https://helper.mainnet.near.org',
    explorerUrl: 'https://explorer.mainnet.near.org',
    keyStore: keyStore,
  }

  const near = await connect({
    ...config,
  });

  window.walletConnection = new WalletConnection(near, "near-staking");

}
