import nearApi from "near-api-js";

const NEAR_RPC_URL = process.env.NEAR_RPC_URL;
const RPC_API_KEY = process.env.RPC_API_KEY;
const NEAR_ARCHIVAL_RPC_URL = process.env.NEAR_ARCHIVAL_RPC_URL;
const ARCHIVAL_RPC_API_KEY = process.env.ARCHIVAL_RPC_API_KEY;
const NETWORK_ID = "mainnet";

const headers = RPC_API_KEY ? { headers: { 'Authorization': `Bearer ${RPC_API_KEY}` } } : {};
const headersForArchivalRPC = ARCHIVAL_RPC_API_KEY ?
  { headers: { 'Authorization': `Bearer ${ARCHIVAL_RPC_API_KEY}` } } :
  {};
const provider = new nearApi.providers.JsonRpcProvider({ url: NEAR_RPC_URL, ...headers });
const archiveProvider = new nearApi.providers.JsonRpcProvider({
  url: NEAR_ARCHIVAL_RPC_URL,
  ...headersForArchivalRPC
});

export const nearRpcConnectionConfig = {
  nodeUrl: NEAR_ARCHIVAL_RPC_URL,
  networkId: NETWORK_ID,
  deps: {},
  ...headersForArchivalRPC
};

export function getProvider(isProviderOfArchiveNode = false) {
  return isProviderOfArchiveNode ? archiveProvider : provider;
}
