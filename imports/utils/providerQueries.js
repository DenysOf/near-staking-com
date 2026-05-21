import { viewLockupState } from "near-lockup-helper";

import { getProvider, nearRpcConnectionConfig } from "./nearProviders";

export async function providerQuery(
  requestType,
  accountId,
  methodName,
  args,
  blockId,
  defaultValue,
  archive = false
) {
  try {
    const rawResult = await getProvider(archive).query({
      request_type: requestType,
      account_id: accountId,
      method_name: methodName,
      args_base64: args,
      block_id: blockId,
    });
    return JSON.parse(Buffer.from(rawResult.result).toString());

  } catch (e) {
    // TODO: Not fatal exceptions
    if (e.type === "AccountDoesNotExist" ||
      e.type === "UntypedError" && e.message.includes("FunctionCallError(HostError(ProhibitedInView"))
    {
      return JSON.parse(defaultValue);
    }
    throw new Error(e.message);
  }
}

export async function checkNearAccount(accountId, blockId = null, archive = false) {
  try {
    return await getProvider(archive).query({
      request_type: "view_account",
      account_id: accountId,
      block_id: blockId || undefined,
      finality: blockId ? undefined : "final",
    })
  } catch (e) {
    console.log(`Check account error: ${e.message}`);
    return null;
  }
}

export async function lastBlockHeight() {
  let finalBlock = await getProvider().block({ finality: "final" });
  return finalBlock.header.height;
}

export async function viewLockup(lockupAccountId, blockHeight) {
  const blockReference = { block_id: blockHeight };
  return viewLockupState(lockupAccountId, nearRpcConnectionConfig, blockReference);
}

export async function getAccountStakeBalance(account, pool, blockHeight, staked = false) {
  return providerQuery(
    "call_function",
    pool,
    staked ? "get_account_staked_balance" : "get_account_unstaked_balance",
    Buffer.from(`{"account_id": "${account}"}`).toString("base64"),
    blockHeight,
    '0',
    true,
  );
}
