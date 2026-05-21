import { Client } from "pg";
import { BN } from 'bn.js';
import { Decimal } from 'meteor/mongo-decimal';
import * as nearApi from "near-api-js";
import { saturatingSub } from 'near-lockup-helper';
import { sha256 } from "js-sha256";

import {
  checkNearAccount,
  getAccountStakeBalance,
  providerQuery,
  viewLockup,
} from "./providerQueries";
import { Blocks, Delegators, FungibleTokens, TxActions } from "../api/models";
import { getBlockInfo } from "./blocks";

const POSTGRESQL_CONNECTION_STRING = process.env.POSTGRESQL_CONNECTION_STRING;
const ERR_MESSAGE = "Unexpected error, try again later";
const PHASE2_TIME = "1602614338293769340";
const MAX_ITERATION_COUNT = 1000;

function formatNearAmount(amountYocto, fracDigits) {
  return nearApi.utils.format.formatNearAmount(amountYocto, fracDigits || 5);
}

function getStartLockupTimestamp(lockupState) {
  const phase2Time = new BN(PHASE2_TIME);
  let lockupTimestamp = BN.max(
    phase2Time.add(lockupState.lockupDuration),
    lockupState.lockupTimestamp
  );
  return lockupState.hasBrokenTimestamp ? phase2Time : lockupTimestamp;
}

function formatVestingInfo(info) {
  if (!info?.hasOwnProperty("start")) {
    return null;
  }
  const start = new Date(info.start.divn(1000000).toNumber()).toUTCString();
  const cliff = new Date(info.cliff.divn(1000000).toNumber()).toUTCString();
  const end = new Date(info.end.divn(1000000).toNumber()).toUTCString();
  return `from ${start} until ${end} with cliff at ${cliff}`;
}

function getLockupTerms(lockupState) {
  const lockupTerms = {};
  const terms = [];

  const lockupReleaseStartTimestamp = getStartLockupTimestamp(lockupState);
  const lockupReleaseStartDate = new Date(lockupReleaseStartTimestamp.divn(1000000).toNumber()).toUTCString();
  terms.push(`Release start date: ${lockupReleaseStartDate}`);
  lockupTerms["lockupReleaseStartDate"] = lockupReleaseStartDate;

  if (lockupState.releaseDuration) {
    const releaseDuration = lockupState.releaseDuration
      .div(new BN("1000000000"))
      .divn(60)
      .divn(60)
      .divn(24)
      .toString(10);
    terms.push(
      `Release duration: ${new BN(releaseDuration).toString()} days`
    );
    lockupTerms["releaseDuration"] = `${new BN(releaseDuration).toString()} days`;
  }

  if (lockupState.vestingInformation) {
    const vestingInfo = formatVestingInfo(lockupState.vestingInformation);
    if (vestingInfo) {
      terms.push(
        `Vesting info: ${vestingInfo}`
      );
      lockupTerms["Vesting info"] = vestingInfo;
    }
  }

  lockupTerms["text"] = terms.join(", ");

  return lockupTerms;
}

export async function nearStakingPools(accountId, lockupAccountId) {
  const accounts = [];
  if (accountId) {
    accounts.push(accountId);
  }
  if (lockupAccountId) {
    accounts.push(lockupAccountId);
  }
  if (accounts.length === 0) {
    return [];
  }

  const pools = await Delegators.rawCollection().aggregate([
    { $match: { "account_id": { $in: accounts } } },
    {
      $group: { _id: { "pool": "$pool", "account_id": "$account_id" } },
    },
    {
      $project: { "pool": "$_id.pool", "accountId": "$_id.account_id", "_id": 0 }
    }
  ]).toArray();

  return pools.map(p => ({ pool: p.pool, accountId: p.accountId }));
}

async function getStakingInfo(accountId, lockupAccountId, blockHeight) {
  const pools = await nearStakingPools(accountId, lockupAccountId);
  const result = [];

  for (const poolInfo of pools) {
    let message = undefined;
    let stakedBalanceYocto;
    let unStakedBalanceYocto;

    try {
      stakedBalanceYocto = await getAccountStakeBalance(poolInfo.accountId, poolInfo.pool, blockHeight, true)
    } catch (ignoredError) {
      stakedBalanceYocto = null;
      message = ERR_MESSAGE;
    }

    try {
      unStakedBalanceYocto = await getAccountStakeBalance(poolInfo.accountId, poolInfo.pool, blockHeight, false)
    } catch (ignoredError) {
      unStakedBalanceYocto = null;
      message = ERR_MESSAGE;
    }

    if (Number(stakedBalanceYocto) || Number(unStakedBalanceYocto) || message) {
      result.push({
        accountId: poolInfo.accountId,
        pool: poolInfo.pool,
        stakedBalanceYocto,
        stakedBalance: stakedBalanceYocto ? formatNearAmount(stakedBalanceYocto, 4) : null,
        unStakedBalanceYocto,
        unStakedBalance: unStakedBalanceYocto ? formatNearAmount(unStakedBalanceYocto, 4) : null,
        message,
      });
    }
  }

  return result;
}

function totalStakeAmount(stakingInfo, accountId, staked = false) {
  const amountYocto = stakingInfo.reduce(
    (sum, current) =>
      new BN(sum).add(new BN(
        Number(staked ? current.stakedBalanceYocto : current.unStakedBalanceYocto) && current.accountId === accountId ?
          staked ? current.stakedBalanceYocto : current.unStakedBalanceYocto :
          '0'
      )).toString(), '0'
  );
  const amount = formatNearAmount(amountYocto, 4);
  return { amountYocto, amount };
}

function getLockedTokenAmount(lockupState) {
  const phase2Time = new BN(PHASE2_TIME);
  const blockTimestamp = lockupState.blockTimestamp;

  if (blockTimestamp.lte(phase2Time)) {
    return saturatingSub(
      lockupState.lockupAmount,
      lockupState.terminationWithdrawnTokens
    );
  }

  let lockupTimestamp = BN.max(
    phase2Time.add(lockupState.lockupDuration),
    lockupState.lockupTimestamp
  );

  if (blockTimestamp.lt(lockupTimestamp)) {
    return saturatingSub(
      lockupState.lockupAmount,
      lockupState.terminationWithdrawnTokens
    );
  }

  let unreleasedAmount;

  if (lockupState.releaseDuration) {
    const startTimestamp = getStartLockupTimestamp(lockupState);
    const endTimestamp = startTimestamp.add(lockupState.releaseDuration);

    if (endTimestamp.lt(blockTimestamp)) {
      unreleasedAmount = new BN(0);
    } else {
      let timeLeft = endTimestamp.sub(blockTimestamp);
      unreleasedAmount = lockupState.lockupAmount
        .mul(timeLeft)
        .div(lockupState.releaseDuration);
    }
  } else {
    unreleasedAmount = new BN(0);
  }

  let unvestedAmount;

  if (lockupState.vestingInformation) {
    if (lockupState.vestingInformation.unvestedAmount) {
      // was terminated
      unvestedAmount = lockupState.vestingInformation.unvestedAmount;
    } else if (lockupState.vestingInformation.start) {
      // we have schedule
      if (blockTimestamp.lt(lockupState.vestingInformation.cliff)) {
        unvestedAmount = lockupState.lockupAmount;
      } else if (blockTimestamp.gte(lockupState.vestingInformation.end)) {
        unvestedAmount = new BN(0);
      } else {
        const timeLeft = lockupState.vestingInformation.end.sub(blockTimestamp);
        const totalTime = lockupState.vestingInformation.end.sub(
          lockupState.vestingInformation.start
        );
        unvestedAmount = lockupState.lockupAmount.mul(timeLeft).div(totalTime);
      }
    }
  }

  if (unvestedAmount === undefined) {
    unvestedAmount = new BN(0);
  }

  return BN.max(
    saturatingSub(unreleasedAmount, lockupState.terminationWithdrawnTokens),
    unvestedAmount
  );
}

export const getAccountBalances = async (accountIds, timestamp, symbols) => {
  let rows = [];
  try {
    const blockTimestamp = new BN(String(new Date(timestamp).getTime()))
      .mul(new BN("1000000")).toString();

    const blockInfo = await findBlockByTimestamp(blockTimestamp);
    if (blockInfo?.block_height) {
      const blockId = Number(blockInfo.block_height);

      for (const accountId of accountIds) {
        if (!accountId) {
          continue;
        }

        const accountInfo = await checkNearAccount(accountId, blockId, true);
        if (!accountInfo) {
          continue;
        }

        let liquidBalance = null,
          lockedBalance = null,
          lockupTerms = {},
          ftBalances = [];

        const balance = formatNearAmount(new BN(accountInfo.amount).toString(), 4);
        let lockupAccountId = accountToLockup("lockup.near", accountId);
        const lockupAccountInfo = await checkNearAccount(lockupAccountId, blockId, true);

        if (!lockupAccountInfo) {
          lockupAccountId = null;
        }

        const staking = await getStakingInfo(accountId, lockupAccountId, blockId);

        if (lockupAccountInfo) {
          try {
            const lockupState = await viewLockup(lockupAccountId, blockId);
            lockupTerms = getLockupTerms(lockupState);
            const lockupAccountBalanceYocto = new BN(lockupAccountInfo.amount).toString();

            const lockupStakedBalances = totalStakeAmount(staking, lockupAccountId, true);
            const lockupStakedBalanceYocto = lockupStakedBalances.amountYocto;

            const lockupUnStakedBalances = totalStakeAmount(staking, lockupAccountId, false);
            const lockupUnStakedBalanceYocto = lockupUnStakedBalances.amountYocto;

            const lockupTotalBalanceYocto = new BN(lockupAccountBalanceYocto)
              .add(new BN(lockupStakedBalanceYocto))
              .add(new BN(lockupUnStakedBalanceYocto))
              .toString();

            const lockedBalanceYocto = getLockedTokenAmount(lockupState).toString();
            lockedBalance = formatNearAmount(lockedBalanceYocto, 4);

            const lockupLiquidBalanceYocto = new BN(lockupTotalBalanceYocto).sub(new BN(lockedBalanceYocto)).toString();
            liquidBalance = formatNearAmount(lockupLiquidBalanceYocto, 4);

          } catch (err) {
            console.log(err)
            liquidBalance = "unknown";
            lockedBalance = "unknown";
            lockupTerms = {
              lockupReleaseStartDate: ERR_MESSAGE,
              text: ERR_MESSAGE,
            };
          }
        }

        for (const symbol of symbols) {
          const token = await FungibleTokens.findOneAsync({symbol});

          if (token && token.token_id && token.decimals) {
            const tokenId = token.token_id;

            try {
              const ftBalance = await providerQuery(
                "call_function",
                tokenId,
                "ft_balance_of",
                Buffer.from(`{"account_id": "${accountId}"}`).toString('base64'),
                blockId,
                "0",
                true,
              );

              const balance = new Decimal(ftBalance)
                .div(Decimal.pow(10, token.decimals))
                .toFixed(5);

              ftBalances.push({
                ftBalance: Number(balance),
                symbol
              });

            } catch (err) {
              console.log(err);
              ftBalances.push({
                ftBalance: ERR_MESSAGE,
                symbol: ""
              });
            }
          }
        }

        const rowsStaking = staking.map(s => ({
          accountId: s.accountId,
          pool: s.pool,
          staked: s.stakedBalance !== null ? s.stakedBalance : s.message,
          unstaked: s.unStakedBalance !== null ? s.unStakedBalance : s.message,
        }));

        rows.push({
          accountId: accountId,
          lockupAccountId: lockupAccountId,
          balance: balance,
          liquidBalance: liquidBalance,
          lockedBalance: lockedBalance,
          lockupTerms: lockupTerms,
          ftBalances: ftBalances,
          blockId: blockId,
          staking: rowsStaking,
        });
      }
    }

  } catch (e) {
    console.log(e);
  }

  return rows;
};

function accountToLockup(masterAccountId, accountId) {
  return `${sha256(Buffer.from(accountId)).toString().slice(0, 40)}.${masterAccountId}`;
}

async function findNearbyBlockInBlockTable(timestamp) {
  return (await Blocks.findOneAsync(
    { timestamp_nanosec: { $gte: new Decimal(String(timestamp)) } },
    { sort: { timestamp_nanosec: 1 } }
  ))?.blockHeight || null;
}

async function findNearbyBlockInTransactionTable(timestamp) {
  return (await TxActions.findOneAsync(
    { block_timestamp: { $gte: new Decimal(String(timestamp)) } },
    { sort: { block_timestamp: 1 } }
  ))?.block_height || null;
}

async function findNearbyBlockInIndexerDatabase(timestamp) {
  let nearbyBlock = null;

  try {
    const client = new Client({
      connectionString: POSTGRESQL_CONNECTION_STRING,
    });
    await client.connect();

    try {
      const res = await client.query(
        "select tx_block_height as height from transactions " +
          "where tx_block_timestamp >= $1 " +
          "order by tx_block_timestamp limit 1",
        [timestamp.toString()]
      );
      const dataset = res.rows;
      nearbyBlock = dataset.length === 1 && dataset[0].height ? Number(dataset[0].height) : null;

    } catch (e) {
      console.log(e);
    } finally {
      await client.end();
    }
  } catch (error) {
    console.log(error);
  }

  return nearbyBlock;
}

async function findBlockNearby(timestamp) {
  const values = [
    await findNearbyBlockInBlockTable(timestamp),
    await findNearbyBlockInTransactionTable(timestamp),
    await findNearbyBlockInIndexerDatabase(timestamp),
  ];
  console.log('Choose from:', values);
  const filteredValues = values.filter(value => !!value);

  if (filteredValues.length === 0) {
    return null;
  }

  return Math.min(...filteredValues);
}


export async function findBlockByTimestamp(timestamp) {
  try {
    console.log(`Block search by timestamp: ${timestamp}`);

    let blockNearby = await findBlockNearby(timestamp);
    if (!blockNearby) {
      console.log(`Could not find the closest block to timestamp: ${timestamp}`);
      return {};
    }
    console.log(`blockNearby: ${blockNearby}`);

    let blockInfo = await getBlockInfo(blockNearby, { isProviderOfArchiveNode: true });
    let blockHeight = blockInfo.blockHeight;
    let blockTimestamp = blockInfo.timestamp_nanosec;
    let count = MAX_ITERATION_COUNT;

    while (count > 0) {
      console.log(
        `blockHeight: ${blockHeight}, blockTimestamp: ${blockTimestamp}, iteration: ${MAX_ITERATION_COUNT - count + 1}`
      );

      if (
        !blockTimestamp
        || new Decimal(blockTimestamp).lessThanOrEqualTo(new Decimal(timestamp.toString()))
        || !blockInfo.prevHeight
      ) {
        break;
      }

      blockInfo = await getBlockInfo(blockInfo.prevHeight, { isProviderOfArchiveNode: true });
      blockHeight = blockInfo.blockHeight;
      blockTimestamp = blockInfo.timestamp_nanosec;
      count -= 1;
    }

    return { block_height: blockHeight, block_timestamp: blockTimestamp };

  } catch (e) {
    console.log(e);
    return {};
  }
}
