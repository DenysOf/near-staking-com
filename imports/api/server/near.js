import { Client } from "pg";
import { Decimal } from "meteor/mongo-decimal";
import { Meteor } from "meteor/meteor";
import nearApi from "near-api-js";
import { SyncedCron } from "meteor/quave:synced-cron";

import {
  Delegators,
  Epochs,
  // FarmRewards,
  // Farms,
  LastValidators,
  // NearPriceHistorical,
  TxActions,
  ValidatorStats,
  Delegators2,
  TxActions2,
  ValidatorStats2,
  StakingStatsHourly,
} from "../models";
import { calculateRewards } from "../../utils/calculate-rewards";
import { getBlockInfo, getEpochInfo } from "../../utils/blocks";
import { getProvider } from "../../utils/nearProviders";
import {
  updateCoinGeckoCurrencies,
  updateNearPriceHistorical,
} from "./coingecko";

const POSTGRESQL_CONNECTION_STRING = process.env.POSTGRESQL_CONNECTION_STRING;
const MAX_BLOCK_HEIGHT = process.env.MAX_BLOCK_HEIGHT;
const BATCH_SIZE_FOR_RECEIVING = Number(process.env.BATCH_SIZE_FOR_RECEIVING) || 10;
const BATCH_SIZE_FOR_STORAGE_TO_DB = Number(process.env.BATCH_SIZE_FOR_STORAGE_TO_DB) || 1000;

const FIRST_EPOCH_HEIGHT = 9820210;
// block: 19842634, timestamp: 2020-10-20T02:12:46.490+00:00
export const MAINNET_FIRST_EPOCH_HEIGHT = 19842634;
// const FARM_FIRST_EPOCH_HEIGHT = 57383472;

const yoctoNEAR = 1000000000000000000000000;

const updateEpochs = async () => {
  try {
    console.log("Update epochs:");

    const lastStoredEpoch = await Epochs.findOneAsync({}, { sort: { blockHeight: -1 } });
    let finalBlock = await getProvider().block({ finality: "final" });
    let epochInfo = await getEpochInfo(finalBlock.header.next_epoch_id);
    let count = 0;

    while (epochInfo.blockHeight >= FIRST_EPOCH_HEIGHT) {
      if (lastStoredEpoch && lastStoredEpoch.blockHeight === epochInfo.blockHeight) {
        break;
      }

      console.log(`${epochInfo.blockHeight} - ${epochInfo.timestamp?.toISOString()}`);

      epochInfo = await getEpochInfo(epochInfo.next_epoch_id);
      count += 1;
    }

    console.log(`Updated ${count} epochs`);
  } catch (e) {
    console.log(e);
  }
};

const updateBlocks = async () => {
  try {
    await getBlockInfo();
  } catch (e) {
    console.log(e);
  }
};

const updateLastValidators = async () => {
  try {
    const validators = await getValidatorsByBlockId(null);
    if (!validators) {
      return;
    }
    const blockHeight = validators.epoch_start_height - 1;
    const date = new Date();
    const dateHour = date.toISOString().slice(0, 10) + ":" + date.getHours();

    await LastValidators.updateAsync(
      {
        blockHeight: blockHeight,
        dateHour: dateHour,
      },
      {
        blockHeight: blockHeight,
        timestamp: new Date(),
        dateHour: dateHour,
        validators: {
          current_validators: validators["current_validators"],
          next_validators: validators["next_validators"],
          current_proposals: validators["current_proposals"],
          current_fisherman: validators["current_fisherman"],
          next_fisherman: validators["next_fisherman"],
        },
      },
      { upsert: true }
    );
  } catch (e) {
    console.log(e);
  }
};

async function getUnprocessedEpochs() {
  const validatorStats = await ValidatorStats.findOneAsync(
    {},
    { sort: { blockHeight: -1 } }
  );
  return Epochs.find(
    {
      blockHeight: {
        $gte: validatorStats
          ? validatorStats.blockHeight
          : MAINNET_FIRST_EPOCH_HEIGHT,
      },
    },
    { sort: { blockHeight: 1 } }
  ).fetchAsync();
}

const updateHistoricalDataOfValidators = async () => {
  const epochs = await getUnprocessedEpochs();
  console.log("Update ValidatorStats and Delegators:");
  for (let i = 0; i < epochs.length; i++) {
    const beginBlockHeight = epochs[i].blockHeight;
    let endBlockHeight = null;
    let timestamp = null;
    if (i < epochs.length - 1) {
      endBlockHeight = epochs[i + 1].blockHeight;
      timestamp = epochs[i + 1].timestamp;
    }
    console.log(`updateValidatorStatsAndDelegators: ${beginBlockHeight}`);
    let keepRunning = true
    while (keepRunning) {
      try {
        await updateValidatorStatsAndDelegators(
          beginBlockHeight,
          endBlockHeight,
          timestamp,
        );

        keepRunning = false;
      } catch (error) {
        console.log(error);
        if (!error.message.includes("Please try again in 30 seconds")) {
          throw new Error(error.message);
        }
        console.log(`restart updateValidatorStatsAndDelegators: ${beginBlockHeight}`);
      }
    }

    if (MAX_BLOCK_HEIGHT && beginBlockHeight >= Number(MAX_BLOCK_HEIGHT)) {
      break;
    }
  }
  console.log(`Updated ${epochs.length} epochs of ValidatorStats`);
};

const updateValidatorsAndDelegatorsFragment = async (
  item,
  allValidators,
  allDelegators,
  epochEndBlockHeight,
  votes,
  isNewValidators = true,
  archive = false,
) => {
  let o = {};

  o.type = isNewValidators ? "new_validators" : "new_proposals";
  o.stake = +item.stake / yoctoNEAR;
  o.prev_stake = +item.stake / yoctoNEAR;
  o.account_id = item.account_id;
  o.is_slashed = "";
  o.num_produced_blocks = 0;
  o.num_expected_blocks = 0;
  o.num_produced_chunks = 0;
  o.num_expected_chunks = 0;
  o.num_produced_endorsements = 0;
  o.num_expected_endorsements = 0;

  const fees = await getPoolFeesByBlockId(
    item.account_id,
    epochEndBlockHeight,
    archive,
  );

  o.pool_fees = (+fees.numerator / +fees.denominator) * 100;

  const delegators = await getPoolDelegatorsByBlockId(
    item.account_id,
    epochEndBlockHeight,
    archive,
  );

  Array.prototype.push.apply(
    allDelegators,
    delegators.map(d => ({ ...d, pool: item.account_id }))
  );

  o.delegators = delegators;
  o.prev_epoch_kickout = "";
  o.vote = votes[item.account_id] ? +votes[item.account_id] / yoctoNEAR : 0;

  allValidators.push(o);
};

const queueProcessing = async (array, callback, batchSize = 10) => {
  const queue = [...array];
  let batch = queue.splice(0, batchSize);

  while (batch.length > 0) {
    await Promise.all(batch.map(async (item) => callback(item)));
    batch = queue.splice(0, batchSize);
  }
};

const updateValidatorStatsAndDelegators = async (
  epochBlockHeight,
  epochEndBlockHeight = null,
  timestamp = null,
  archive = false,
) => {
  const validators = await getValidatorsByBlockId(epochEndBlockHeight, archive);
  if (!validators) {
    return;
  }
  const blockHeight = validators.epoch_start_height - 1;
  const votes = await getVotesByBlockId(epochEndBlockHeight, archive);

  let allValidators = [];
  let allDelegators = [];
  let totalValidatorsStake = 0;
  let cumulativeStake = 0;

  await queueProcessing(
    validators["current_validators"],
    async (item) => {
      let o = {};
      const fees = await getPoolFeesByBlockId(
        item.account_id,
        epochEndBlockHeight,
        archive,
      );

      let fee = (+fees.numerator / +fees.denominator) * 100;
      o.type = "current_validators";
      o.stake = +item.stake / yoctoNEAR;
      o.prev_stake = o.stake;
      o.second_prev_stake = o.stake;
      o.prev_epoch_kickout = "";

      const nextValidator = validators["next_validators"].find(
        i => i.account_id === item.account_id
      );
      if (nextValidator) {
        o.type = `${o.type},next_validators`;
        o.prev_stake = o.stake;
        o.stake = +nextValidator.stake / yoctoNEAR;
      }

      const currentProposal = validators["current_proposals"].find(
        i => i.account_id === item.account_id
      );
      if (currentProposal) {
        o.type = `${o.type},current_proposals`;
        o.second_prev_stake = o.prev_stake;
        o.prev_stake = o.stake;
        o.stake = +currentProposal.stake / yoctoNEAR;
      }

      const prevEpochKickOut = validators["prev_epoch_kickout"].find(
        i => i.account_id === item.account_id
      );
      if (prevEpochKickOut) {
        o.prev_epoch_kickout = prevEpochKickOut.reason;
      }

      o.account_id = item.account_id;
      o.is_slashed = item.is_slashed;
      o.num_produced_blocks = item.num_produced_blocks;
      o.num_expected_blocks = item.num_expected_blocks;
      o.num_produced_chunks = item.num_produced_chunks;
      o.num_expected_chunks = item.num_expected_chunks;
      o.num_produced_endorsements = item.num_produced_endorsements;
      o.num_expected_endorsements = item.num_expected_endorsements;
      o.pool_fees = fee;

      const delegators = await getPoolDelegatorsByBlockId(
        item.account_id,
        epochEndBlockHeight,
        archive,
      );

      if (delegators.length > 0) {
        Array.prototype.push.apply(
          allDelegators,
          delegators.map(d => ({ ...d, pool: item.account_id }))
        );

        o.delegators = delegators;
        o.vote = votes[item.account_id] ? +votes[item.account_id] / yoctoNEAR : 0;
        totalValidatorsStake = totalValidatorsStake + o.stake;

        allValidators.push(o);
      }
    },
    BATCH_SIZE_FOR_RECEIVING
  );

  await queueProcessing(
    validators["next_validators"],
    async (item) => {
      if (!validators["current_validators"].some(i => i.account_id === item.account_id)) {
        await updateValidatorsAndDelegatorsFragment(
          item,
          allValidators,
          allDelegators,
          epochEndBlockHeight,
          votes,
          true,
          archive,
        );
      }
    },
    BATCH_SIZE_FOR_RECEIVING
  );

  await queueProcessing(
    validators["current_proposals"],
    async (item) => {
      if (
        !validators["current_validators"].some(i => i.account_id === item.account_id) &&
        !validators["next_validators"].some(i => i.account_id === item.account_id)
      ) {
        await updateValidatorsAndDelegatorsFragment(
          item,
          allValidators,
          allDelegators,
          epochEndBlockHeight,
          votes,
          false,
          archive,
        );
      }
    },
    BATCH_SIZE_FOR_RECEIVING
  );

  /* Sort by stake value */
  allValidators.sort(function (a, b) {
    return (+a.stake < +b.stake) ? 1 : ((+a.stake > +b.stake) ? -1 : 0);
  });

  const { cumulative, kicked } = await cumulativeStatsAllTime();
  const cumulativeLastDays = await cumulativeStats(timestamp);

  allValidators = allValidators.map(item => {
    let r = {};

    r.type = item.type;
    r.stake = item.stake;
    r.prev_stake = item.prev_stake;
    r.second_prev_stake = item.second_prev_stake;
    r.type = item.type;
    r.account_id = item.account_id;
    r.is_slashed = item.is_slashed;
    r.num_produced_blocks = item.num_produced_blocks;
    r.num_expected_blocks = item.num_expected_blocks;
    r.num_produced_chunks = item.num_produced_chunks;
    r.num_expected_chunks = item.num_expected_chunks;
    r.num_produced_endorsements = item.num_produced_endorsements;
    r.num_expected_endorsements = item.num_expected_endorsements;
    r.pool_fees = item.pool_fees;
    r.delegatorsCount = item.delegators.length;
    r.vote = item.vote;
    r.prev_epoch_kickout = item.prev_epoch_kickout;
    cumulativeStake = cumulativeStake + +r.stake / +totalValidatorsStake;
    r.cumulative_stake = +cumulativeStake * 100;

    if (cumulativeLastDays[item.account_id]) {
      r.validator_total_uptime = (
        (cumulativeLastDays[item.account_id].num_produced_blocks /
          cumulativeLastDays[item.account_id].num_expected_blocks) *
        100
      ).toFixed(2);
    } else {
      r.validator_total_uptime = 100;
    }

    if (cumulativeLastDays[item.account_id]) {
      r.validator_total_uptime_chunks = (
        (cumulativeLastDays[item.account_id].num_produced_chunks /
          cumulativeLastDays[item.account_id].num_expected_chunks) *
        100
      ).toFixed(2);
    } else {
      r.validator_total_uptime_chunks = 100;
    }

    if (cumulativeLastDays[item.account_id]) {
      r.validator_total_uptime_endorsements = (
        (cumulativeLastDays[item.account_id].num_produced_endorsements /
          cumulativeLastDays[item.account_id].num_expected_endorsements) *
        100
      ).toFixed(2);
    } else {
      r.validator_total_uptime_endorsements = 100;
    }

    if (cumulative[item.account_id]) {
      r.validator_total_uptime_all_time = (
        (cumulative[item.account_id].num_produced_blocks /
          cumulative[item.account_id].num_expected_blocks) *
        100
      ).toFixed(2);
    } else {
      r.validator_total_uptime_all_time = 100;
    }

    if (cumulative[item.account_id]) {
      r.validator_total_uptime_all_time_chunks = (
        (cumulative[item.account_id].num_produced_chunks /
          cumulative[item.account_id].num_expected_chunks) *
        100
      ).toFixed(2);
    } else {
      r.validator_total_uptime_all_time_chunks = 100;
    }

    if (cumulative[item.account_id]) {
      r.validator_total_uptime_all_time_endorsements = (
        (cumulative[item.account_id].num_produced_endorsements /
          cumulative[item.account_id].num_expected_endorsements) *
        100
      ).toFixed(2);
    } else {
      r.validator_total_uptime_all_time_endorsements = 100;
    }

    if (kicked[item.account_id]) {
      r.validator_total_epochs =
        kicked[item.account_id].total_epochs.toFixed(0);
      r.validator_total_kicked_times =
        kicked[item.account_id].kicked_times.toFixed(0);
    } else {
      r.validator_total_epochs = 0;
      r.validator_total_kicked_outs = 0;
    }

    return r;
  });

  const allPools = await findAllPools();
  const validatorAccounts = allValidators.map(v => v.account_id);

  await queueProcessing(
    allPools,
    async (pool) => {
      if (!validatorAccounts.includes(pool)) {
        const delegators = await getPoolDelegatorsByBlockId(
          pool,
          epochEndBlockHeight,
          archive,
        );

        Array.prototype.push.apply(
          allDelegators,
          delegators.map(d => ({ ...d, pool }))
        );
      }
    },
    BATCH_SIZE_FOR_RECEIVING,
  );

  let lastBlock;
  try {
    lastBlock = await getProvider(archive).block({
      blockId: epochEndBlockHeight
        ? epochEndBlockHeight
        : await getLastBlockHeight(),
    });
  } catch (e) {
    console.log(e.message);
    return;
  }

  const {
    minimum_stake_ratio: minStakeRatio,
    protocol_version: protocolVersion
  } = await getProvider(archive).experimental_protocolConfig({ block_id: lastBlock.header.height });

  const {
    current_validators: currentValidators,
    next_validators: nextValidators,
    current_proposals: currentProposals,
  } = validators;
  const maxNumberOfSeats = 300;

  const pCurrent = nearApi.validators.findSeatPrice(
    currentValidators,
    maxNumberOfSeats,
    minStakeRatio,
    protocolVersion
  );
  const pNext = nearApi.validators.findSeatPrice(nextValidators, maxNumberOfSeats, minStakeRatio, protocolVersion);
  const pProposals = nearApi.validators.findSeatPrice(currentProposals, maxNumberOfSeats, minStakeRatio, protocolVersion);

  const priceCurrent = +pCurrent / yoctoNEAR;
  const priceNext = +pNext / yoctoNEAR;
  const priceProposals = +pProposals / yoctoNEAR;

  const blockTimestamp = timestamp ? new Date(timestamp) : new Date();
  /*const blockDate = new Date(blockTimestamp).toISOString().slice(0, 10);
  const nearPriceHistorical = await NearPriceHistorical.findOneAsync({ date: blockDate });
  if (!nearPriceHistorical) {
    throw new Error(`No price found for date: ${blockDate}`);
  }*/
  const lastValidators = await getValidatorsByBlockId(epochEndBlockHeight, archive);

  console.log(`Epoch updating: ${epochBlockHeight}`);

  if (blockHeight === lastValidators?.epoch_start_height - 1) {
    await (archive ? ValidatorStats2 : ValidatorStats).updateAsync(
      { blockHeight: epochBlockHeight },
      {
        blockHeight: epochBlockHeight,
        timestamp: blockTimestamp,
        seatPrice: priceCurrent,
        seatPriceNext: priceNext,
        seatPriceProposals: priceProposals,
        validators: allValidators,
        totalVotes: {},
        totalValidatorsStake: totalValidatorsStake,
        totalDelegators: allDelegators.length,
      },
      { upsert: true }
    );

    await queueProcessing(
      allDelegators,
      async (delegator) => {
        await (archive ? Delegators2 : Delegators).updateAsync(
          {
            account_id: delegator.account_id,
            pool: delegator.pool,
            blockHeight: epochBlockHeight,
          },
          {
            $set: {
              blockHeight: epochBlockHeight,
              blockTimestamp,
              account_id: delegator.account_id,
              pool: delegator.pool,
              unstaked_balance: delegator.unstaked_balance,
              staked_balance: delegator.staked_balance,
              can_withdraw: delegator.can_withdraw,
              // priceInfo: nearPriceHistorical.price,
            },
          },
          { upsert: true }
        );
      },
      BATCH_SIZE_FOR_STORAGE_TO_DB
    )
  }

  console.log('Epoch update successful');
};

async function getValidatorsByBlockId(blockId = null, archive = false) {
  try {
    const validators = await getProvider(archive).validators(blockId);
    return { ...validators };
  } catch (e) {
    console.log(e);

    if (e.type === "UntypedError" && e.message.includes("Unknown Epoch")) {
      return null;
    }

    throw new Error(e.message);
  }
}

async function providerQuery(
  requestType,
  accountId,
  methodName,
  args,
  blockId,
  defaultValue,
  archive = false,
) {
  try {
    //console.log(`Called method: ${methodName}`);
    //console.log(args);
    const rawResult = await getProvider(archive).query({
      request_type: requestType,
      account_id: accountId,
      method_name: methodName,
      args_base64: args,
      block_id: blockId,
    });
    return JSON.parse(Buffer.from(rawResult.result).toString());
  } catch (e) {
    console.log(e);
    // TODO: Not fatal exceptions
    if (
      e.type === "AccountDoesNotExist" ||
      (e.type === "UntypedError" &&
        e.message.includes("FunctionCallError(HostError(ProhibitedInView")) ||
      (e.type === "UntypedError" &&
        e.message.includes("CompilationError(CodeDoesNotExist")) ||
      (e.type === "UntypedError" &&
        e.message.includes("HostError(GuestPanic")) ||
      (e.type === "UntypedError" &&
        e.message.includes("MethodResolveError(MethodNotFound)")) ||
      (e.type === "UntypedError" &&
        e.message.includes("is garbage collected on this node, use an archival node to fetch historical data")) ||
      (e.type === "UntypedError" &&
        String(e.message).match(/Account ID .+ is invalid/))
    ) {
      return JSON.parse(defaultValue);
    }
    throw new Error(e.message);
  }
}

async function getVotesByBlockId(blockId = null, archive = false) {
  return await providerQuery(
    "call_function",
    "transfer-vote.near",
    "get_votes",
    "e30=",
    blockId ? blockId : await getLastBlockHeight(),
    "0",
    archive,
  );
}

async function getPoolFeesByBlockId(poolId, blockId = null, archive = false) {
  return await providerQuery(
    "call_function",
    poolId,
    "get_reward_fee_fraction",
    "e30=",
    blockId ? blockId : await getLastBlockHeight(),
    '{"numerator": 0, "denominator": 1}',
    archive,
  );
}

async function getOnePagePoolDelegators(
  poolId,
  fromIndex = 0,
  limit = 100,
  blockId = null,
  archive = false,
) {
  return providerQuery(
    "call_function",
    poolId,
    "get_accounts",
    Buffer.from(`{"from_index": ${fromIndex}, "limit": ${limit}}`).toString(
      "base64"
    ),
    blockId ? blockId : await getLastBlockHeight(),
    "[]",
    archive,
  );
}

async function getPoolDelegatorsByBlockId(poolId, blockId = null, archive = false) {
  try {
    let result = [];
    let fromIndex = 0;
    let limit = 100;
    let delegators = await getOnePagePoolDelegators(
      poolId,
      fromIndex,
      limit,
      blockId,
      archive,
    );

    while (delegators.length > 0) {
      Array.prototype.push.apply(result, delegators);
      if (delegators.length < limit) {
        break;
      }
      fromIndex += limit;
      delegators = await getOnePagePoolDelegators(
        poolId,
        fromIndex,
        limit,
        blockId,
        archive,
      );
    }

    console.log(`${new Date().toISOString()} Pool: ${poolId}: ${result.length}`);

    return result;
  } catch (e) {
    console.log(e);
    throw new Error(e.message);
  }
}

/*async function getPoolOwnerId(poolId, blockId = null) {
  return await providerQuery(
    "call_function",
    poolId,
    "get_owner_id",
    "e30=",
    blockId ? blockId : await getLastBlockHeight(),
    '""'
  );
}*/

export async function getPoolDetailsByPoolId(poolId, blockId = null) {
  return await providerQuery(
    "call_function",
    "pool-details.near",
    "get_fields_by_pool",
    Buffer.from(`{"pool_id": "${poolId}"}`).toString("base64"),
    blockId ? blockId : await getLastBlockHeight(),
    '""'
  );
}

export const findAllPools = async (blockHeight = null) => {
  if (blockHeight) {
    const validatorStats = await ValidatorStats.findOneAsync({
      blockHeight: { $eq: blockHeight },
    });
    if (!validatorStats) {
      return [];
    }
  }
  return await ValidatorStats.rawCollection().distinct(
    "validators.account_id",
    { blockHeight: { $lte: blockHeight ? blockHeight : 9999999999999 } }
  );
};

async function cumulativeStatsAllTime() {
  const validatorStats = await ValidatorStats.find({}).fetchAsync();
  let cumulative = [];
  let kicked = [];

  for (const item of validatorStats) {
    for (const item2 of item.validators) {
      if (!cumulative[item2.account_id]) {
        cumulative[item2.account_id] = [];
      }

      if (cumulative[item2.account_id].num_expected_blocks === undefined) {
        cumulative[item2.account_id].num_expected_blocks =
          item2.num_expected_blocks;
      } else {
        cumulative[item2.account_id].num_expected_blocks =
          cumulative[item2.account_id].num_expected_blocks +
          item2.num_expected_blocks;
      }

      if (cumulative[item2.account_id].num_expected_chunks === undefined) {
        cumulative[item2.account_id].num_expected_chunks =
          item2.num_expected_chunks;
      } else {
        cumulative[item2.account_id].num_expected_chunks =
          cumulative[item2.account_id].num_expected_chunks +
          item2.num_expected_chunks;
      }

      if (cumulative[item2.account_id].num_expected_endorsements === undefined) {
        cumulative[item2.account_id].num_expected_endorsements =
          item2.num_expected_endorsements;
      } else {
        cumulative[item2.account_id].num_expected_endorsements =
          cumulative[item2.account_id].num_expected_endorsements +
          item2.num_expected_endorsements;
      }

      if (cumulative[item2.account_id].num_produced_blocks === undefined) {
        cumulative[item2.account_id].num_produced_blocks =
          item2.num_produced_blocks;
      } else {
        cumulative[item2.account_id].num_produced_blocks =
          cumulative[item2.account_id].num_produced_blocks +
          item2.num_produced_blocks;
      }

      if (cumulative[item2.account_id].num_produced_chunks === undefined) {
        cumulative[item2.account_id].num_produced_chunks =
          item2.num_produced_chunks;
      } else {
        cumulative[item2.account_id].num_produced_chunks =
          cumulative[item2.account_id].num_produced_chunks +
          item2.num_produced_chunks;
      }

      if (cumulative[item2.account_id].num_produced_endorsements === undefined) {
        cumulative[item2.account_id].num_produced_endorsements =
          item2.num_produced_endorsements;
      } else {
        cumulative[item2.account_id].num_produced_endorsements =
          cumulative[item2.account_id].num_produced_endorsements +
          item2.num_produced_endorsements;
      }

      if (!kicked[item2.account_id]) {
        kicked[item2.account_id] = [];
        kicked[item2.account_id].total_epochs = 0;
        kicked[item2.account_id].kicked_times = 0;
      }

      kicked[item2.account_id].total_epochs++;

      if (
        item2.prev_epoch_kickout !== "" &&
        item2.prev_epoch_kickout.NotEnoughStake === undefined
      ) {
        kicked[item2.account_id].kicked_times++;
      }
    }
  }
  return { cumulative, kicked };
}

async function cumulativeStats(timestamp = null) {
  let lastDate = timestamp ? new Date(timestamp.getTime()) : new Date();
  lastDate.setDate(lastDate.getDate() - 7);

  const validatorStats = await ValidatorStats.find({
    timestamp: { $gte: lastDate },
  }).fetchAsync();
  let cumulative = [];

  for (const item of validatorStats) {
    for (const item2 of item.validators) {
      if (!cumulative[item2.account_id]) {
        cumulative[item2.account_id] = [];
      }

      if (cumulative[item2.account_id].num_expected_blocks === undefined) {
        cumulative[item2.account_id].num_expected_blocks =
          item2.num_expected_blocks;
      } else {
        cumulative[item2.account_id].num_expected_blocks =
          cumulative[item2.account_id].num_expected_blocks +
          item2.num_expected_blocks;
      }

      if (cumulative[item2.account_id].num_produced_blocks === undefined) {
        cumulative[item2.account_id].num_produced_blocks =
          item2.num_produced_blocks;
      } else {
        cumulative[item2.account_id].num_produced_blocks =
          cumulative[item2.account_id].num_produced_blocks +
          item2.num_produced_blocks;
      }

      if (cumulative[item2.account_id].num_expected_chunks === undefined) {
        cumulative[item2.account_id].num_expected_chunks =
          item2.num_expected_chunks;
      } else {
        cumulative[item2.account_id].num_expected_chunks =
          cumulative[item2.account_id].num_expected_chunks +
          item2.num_expected_chunks;
      }

      if (cumulative[item2.account_id].num_produced_chunks === undefined) {
        cumulative[item2.account_id].num_produced_chunks =
          item2.num_produced_chunks;
      } else {
        cumulative[item2.account_id].num_produced_chunks =
          cumulative[item2.account_id].num_produced_chunks +
          item2.num_produced_chunks;
      }

      if (cumulative[item2.account_id].num_expected_endorsements === undefined) {
        cumulative[item2.account_id].num_expected_endorsements =
          item2.num_expected_endorsements;
      } else {
        cumulative[item2.account_id].num_expected_endorsements =
          cumulative[item2.account_id].num_expected_endorsements +
          item2.num_expected_endorsements;
      }

      if (cumulative[item2.account_id].num_produced_endorsements === undefined) {
        cumulative[item2.account_id].num_produced_endorsements =
          item2.num_produced_endorsements;
      } else {
        cumulative[item2.account_id].num_produced_endorsements =
          cumulative[item2.account_id].num_produced_endorsements +
          item2.num_produced_endorsements;
      }
    }
  }
  return cumulative;
}

function getAmountFromReceipt(receiptOutcome, action) {
  const methodName = action.FunctionCall.method_name;
  let regex = null;

  if (methodName === 'withdraw' || methodName === 'withdraw_all') {
    regex = new RegExp("@.+ withdrawing (\\d+).", "m");
  } else if (methodName === 'stake' || methodName === 'deposit_and_stake' || methodName === 'stake_all') {
    regex = new RegExp("@.+ staking (\\d+).", "m");
  } else if (methodName === 'unstake' || methodName === 'unstake_all') {
    regex = new RegExp("@.+ unstaking (\\d+).", "m");
  } else if (methodName === 'deposit') {
    regex = new RegExp("@.+ deposited (\\d+).", "m");
  } else if (methodName === 'claim') {
    regex = new RegExp(".+ receives (\\d+) of", "m");
  }

  const logs = (receiptOutcome?.outcome?.logs || []).join("\n");
  let amount = null;
  const logParams = logs.match(regex);

  if (logParams) {
    amount = logParams[1];
  }

  return amount;
}

function parseTransaction(resultRow, pools, determineAmount = false) {
  let transaction = resultRow.transaction;

  if (transaction?.transaction?.hash) {
    const {
      transaction_hash: hash,
      block_timestamp: blockTimestamp,
      block_height: blockHeight
    } = resultRow;

    const mainActions = transaction.transaction.actions?.filter(
      a => !!a.FunctionCall?.method_name
    ) || [];

    if (mainActions.length > 0) {
      const transactions = [];

      transaction.receipts?.filter(
        r =>
          pools.includes(r.receipt?.receiver_id) &&
          r.receipt.predecessor_id !== 'system' &&
          (r.execution_outcome?.outcome?.status?.hasOwnProperty("SuccessValue") ||
            r.execution_outcome?.outcome?.status?.hasOwnProperty("SuccessReceiptId"))
      ).forEach(r => {
        r.receipt?.receipt?.Action?.actions?.forEach(action => {
          const methodName = action?.FunctionCall?.method_name;
          if (
            ['deposit', 'deposit_and_stake', 'withdraw_all', 'withdraw',
              'stake', 'stake_all', 'unstake', 'unstake_all', 'claim'].includes(methodName)
          ) {
            transactions.push({
              transaction_hash: hash,
              block_timestamp: blockTimestamp,
              block_height: blockHeight,
              receiver_account_id: r.receipt.receiver_id,
              receipt_receiver_account_id: r.receipt.receiver_id,
              predecessor_account_id: r.receipt.predecessor_id,
              method_name: methodName,
              deposit: action.FunctionCall.deposit,
              args_base64: action.FunctionCall.args,
              amount: determineAmount
                ? getAmountFromReceipt(r.execution_outcome, action)
                : undefined,
            });
          }
        });
      });

      return transactions;
    }
  } else {
    console.log(`Transaction data: ${resultRow} does not contain a payload.`);
  }

  return null;
}

async function getTransactions(blockTimestamp, limit) {
  try {
    const pools = await findAllPools();
    const allPools = pools.join("','");

    const query =
      `select t.transaction_hash,
           t.tx_block_timestamp as block_timestamp,
           t.tx_block_height as block_height,
           t.transaction
       from transactions as t
       inner join account_txs as at on at.transaction_hash = t.transaction_hash
       where t.tx_block_timestamp >= $1
       and at.account_id IN ('${allPools}')
       order by t.tx_block_timestamp
       limit $2`;

    return getTransactionsFromIndexerDb(
      query,
      [
        blockTimestamp.toString(),
        limit,
      ],
      pools
    );

  } catch (e) {
    console.log(e);
    return { transactions: [], fetched: 0, last_timestamp: blockTimestamp };
  }
}

async function lastTransactionBlock() {
  let blockTimestamp = await getEpochBlockTimestamp(MAINNET_FIRST_EPOCH_HEIGHT);
  let blockHeight = MAINNET_FIRST_EPOCH_HEIGHT;
  const lastBlockTimestamp = await TxActions.find(
    {},
    { sort: { block_timestamp: -1 }, limit: 1 }
  ).fetchAsync();
  if (lastBlockTimestamp.length > 0) {
    blockTimestamp = lastBlockTimestamp[0].block_timestamp;
    blockHeight = lastBlockTimestamp[0].block_height;
  }
  return { blockTimestamp: blockTimestamp, blockHeight: blockHeight };
}

export const updateTransactions = async () => {
  try {
    console.log("Update transactions:");

    let { blockTimestamp } = await lastTransactionBlock();
    if (!blockTimestamp) {
      console.log("The epochs collection is empty.");
      return;
    }

    const limit = 1000;
    let lastBlockTimestamp = blockTimestamp?.toString() || null;

    let { transactions, fetched, last_timestamp } = await getTransactions(lastBlockTimestamp, limit);
    let nextLastBlockTimestamp = last_timestamp?.toString() || null;

    console.log(lastBlockTimestamp, nextLastBlockTimestamp, limit, fetched, transactions.length);

    let maxBlockHeight = 9999999999999;
    if (MAX_BLOCK_HEIGHT) {
      const lastEpoch = await Epochs.findOneAsync(
        { blockHeight: { $gt: Number(MAX_BLOCK_HEIGHT) } },
        { sort: { blockHeight: 1 } }
      );
      if (lastEpoch) {
        maxBlockHeight = lastEpoch.blockHeight;
      }
    }

    while (fetched > 0 && lastBlockTimestamp !== nextLastBlockTimestamp) {
      if (transactions.length > 0) {
        if (Number(transactions[0].block_height) > maxBlockHeight) {
          break;
        }

        for (const item of transactions) {
          // console.log(item.transaction_hash, item.block_timestamp)
          await TxActions.updateAsync(
            {
              transaction_hash: item.transaction_hash,
              method_name: item.method_name,
            },
            {
              transaction_hash: item.transaction_hash,
              block_timestamp: Decimal(item.block_timestamp),
              block_height: Number(item.block_height),
              receiver_id: item.receiver_account_id,
              receipt_receiver_id: item.receipt_receiver_account_id,
              predecessor_account_id: item.predecessor_account_id,
              account_id: item.predecessor_account_id,
              pool_id: [".poolv1.near", ".pool.near"].find((s) =>
                item.receipt_receiver_account_id.endsWith(s)
              )
                ? item.receipt_receiver_account_id
                : null,
              method_name: item.method_name ? item.method_name : "",
              deposit: new Decimal(Number(item.deposit)).toFixed(0),
              args: /^\[.+]$/.test(item.args_base64)
                ? String.fromCharCode.apply(null, JSON.parse(item.args_base64))
                : item.args_base64
                  ? Buffer.from(item.args_base64, "base64").toString("utf-8")
                  : "{}",
            },
            { upsert: true }
          );
        }
      }

      lastBlockTimestamp = nextLastBlockTimestamp;
      const transactionsData = await getTransactions(lastBlockTimestamp, limit);

      transactions = transactionsData.transactions;
      fetched = transactionsData.fetched;
      nextLastBlockTimestamp = transactionsData.last_timestamp?.toString() || null

      console.log(lastBlockTimestamp, nextLastBlockTimestamp, limit, fetched, transactions.length);
    }
  } catch (e) {
    console.log(e);
  }
};

export async function getEpochBlockTimestamp(blockHeight) {
  let epoch = await Epochs.findOneAsync({ blockHeight });
  if (epoch) {
    return epoch.blockTimestamp;
  }
  return null;
}

async function findLastEpochByExistingTxs() {
  const { blockHeight } = await lastTransactionBlock();
  if (blockHeight) {
    const recentEpochByExistingTxs = await Epochs.findOneAsync(
      { blockHeight: { $lte: blockHeight, $gte: MAINNET_FIRST_EPOCH_HEIGHT } },
      { sort: { blockHeight: -1 } }
    );
    if (recentEpochByExistingTxs) {
      return recentEpochByExistingTxs.blockHeight;
    } else {
      console.log("Too little data to updating.");
      return 0;
    }
  } else {
    console.log("The epochs collection is empty.");
    return 0;
  }
}

async function findNextEpochBlockHeight(from, epochs) {
  let toBlockHeight = null;
  let timestamp = null;
  if (from < epochs.length - 1) {
    toBlockHeight = epochs[from + 1].blockHeight;
    timestamp = epochs[from + 1].timestamp;
  } else {
    const nextEpoch = await Epochs.findOneAsync(
      { blockHeight: { $gt: epochs[from].blockHeight } },
      { sort: { blockHeight: 1 } }
    );
    if (nextEpoch) {
      toBlockHeight = nextEpoch.blockHeight;
      timestamp = nextEpoch.timestamp;
    }
  }
  return { toBlockHeight: toBlockHeight, timestamp: timestamp };
}

async function updateDelegators() {
  console.log("Update Delegators:");
  const lastCompletedDelegator = await Delegators.findOneAsync(
    { transactionInfo: { $exists: true } },
    { sort: { blockHeight: -1 } }
  );
  const lastDelegator = await Delegators.findOneAsync({}, { sort: { blockHeight: -1 } });
  let lastDelegatorBlockHeight = lastDelegator
    ? lastDelegator.blockHeight
    : MAINNET_FIRST_EPOCH_HEIGHT;
  const recentEpochByExistingTxs = await findLastEpochByExistingTxs();
  if (recentEpochByExistingTxs) {
    lastDelegatorBlockHeight = Math.min(
      lastDelegatorBlockHeight,
      recentEpochByExistingTxs
    );
  } else {
    return;
  }

  const epochs = await Epochs.find(
    {
      blockHeight: {
        $gte: lastCompletedDelegator
          ? lastCompletedDelegator.blockHeight
          : MAINNET_FIRST_EPOCH_HEIGHT,
        $lte: lastDelegatorBlockHeight,
      },
    },
    { sort: { blockHeight: 1 } }
  ).fetchAsync();

  let prevEpochBlockHeight = null;
  if (epochs.length > 0) {
    let prevEpoch = await Epochs.findOneAsync(
      { blockHeight: { $lt: epochs[0].blockHeight } },
      { sort: { blockHeight: -1 } }
    );
    if (prevEpoch) {
      prevEpochBlockHeight = prevEpoch.blockHeight;
    }
  }

  for (let i = 0; i < epochs.length; i++) {
    if (i > 0) {
      prevEpochBlockHeight = epochs[i - 1].blockHeight;
    }

    const fromBlockHeight = epochs[i].blockHeight;
    let { toBlockHeight, timestamp } = await findNextEpochBlockHeight(i, epochs);
    if (!toBlockHeight) {
      toBlockHeight = 9999999999999;
    }

    console.log(`updateDelegators: ${fromBlockHeight}`);
    await updateOneDelegatorsEpoch(
      fromBlockHeight,
      toBlockHeight,
      timestamp,
      prevEpochBlockHeight
    );

    if (MAX_BLOCK_HEIGHT && fromBlockHeight >= Number(MAX_BLOCK_HEIGHT)) {
      break;
    }
  }
  console.log(`Updated ${epochs.length} epochs of Delegators`);
}

async function updateOneDelegatorsEpoch(
  fromBlockHeight,
  toBlockHeight,
  timestamp = null,
  prevEpochBlockHeight = null,
  archive = false,
  isThisRecalculationOfFirstEpoch = false,
) {
  const delegators = await (archive ? Delegators2 : Delegators).find({ blockHeight: fromBlockHeight }).fetchAsync();

  await queueProcessing(
    delegators,
    async (delegator) => {
      const txAction = await (archive ? TxActions2 : TxActions).find({
        receipt_receiver_id: delegator.pool,
        block_height: { $lt: toBlockHeight, $gte: fromBlockHeight },
        predecessor_account_id: delegator.account_id,
      }).fetchAsync();

      const { rewards, staked, unStaked, withdrawn } = await calculateRewards(
        prevEpochBlockHeight,
        delegator.account_id,
        delegator.pool,
        delegator.staked_balance,
        delegator.unstaked_balance,
        txAction,
        archive,
        isThisRecalculationOfFirstEpoch,
      );

      await (archive ? Delegators2 : Delegators).updateAsync(
        { _id: delegator._id },
        {
          $set: {
            transactionInfo: buildTransactionInfo(txAction),
            rewards,
            staked,
            unStaked,
            withdrawn,
          },
        },
        { upsert: true }
      );
    },
    BATCH_SIZE_FOR_STORAGE_TO_DB,
  );

  // Post-processing closed delegators.
  const withdrawTxs = await (archive ? TxActions2 : TxActions).find({
    block_height: { $lt: toBlockHeight, $gte: fromBlockHeight },
    method_name: "withdraw_all"
  }).fetchAsync();
  console.log(`Number of withdrawal transactions: ${withdrawTxs.length}`);

  const blockTimestamp = timestamp ? new Date(timestamp) : new Date();

  await queueProcessing(
    withdrawTxs,
    async (tx) => {
      const unStakedBalance = await providerQuery(
        "call_function",
        tx.receipt_receiver_id,
        "get_account_unstaked_balance",
        Buffer.from(`{"account_id": "${tx.predecessor_account_id}"}`).toString("base64"),
        toBlockHeight !== 9999999999999 ? toBlockHeight : await getLastBlockHeight(),
        '0'
      );

      if (unStakedBalance !== '0') {
        return;
      }

      const someDelegator = await (archive ? Delegators2 : Delegators).findOneAsync({
        account_id: tx.predecessor_account_id,
        pool: tx.receipt_receiver_id,
        blockHeight: fromBlockHeight,
      });

      if (someDelegator?.unstaked_balance === "0") {
        return;
      }

      const txAction = await (archive ? TxActions2 : TxActions).find({
        receipt_receiver_id: tx.receipt_receiver_id,
        block_height: { $lt: toBlockHeight, $gte: fromBlockHeight },
        predecessor_account_id: tx.predecessor_account_id,
      }).fetchAsync();

      const { rewards, staked, unStaked, withdrawn } = await calculateRewards(
        prevEpochBlockHeight,
        tx.predecessor_account_id,
        tx.receipt_receiver_id,
        someDelegator?.staked_balance || 0,
        someDelegator?.unstaked_balance || 0,
        txAction,
        archive,
        isThisRecalculationOfFirstEpoch,
      );

      if (!someDelegator) {
        await (archive ? Delegators2 : Delegators).updateAsync(
          {
            account_id: tx.predecessor_account_id,
            pool: tx.receipt_receiver_id,
            blockHeight: fromBlockHeight,
          },
          {
            account_id: tx.predecessor_account_id,
            blockHeight: fromBlockHeight,
            blockTimestamp,
            unstaked_balance: "0",
            staked_balance: "0",
            can_withdraw: true,
            pool: tx.receipt_receiver_id,
            transactionInfo: buildTransactionInfo(txAction),
            rewards,
            staked,
            unStaked,
            withdrawn,
          },
          { upsert: true }
        );

        console.log(
          `Added missing delegator for transaction_hash: ${tx.transaction_hash}`
        );
      } else {
        await (archive ? Delegators2 : Delegators).updateAsync(
          { _id: someDelegator._id },
          {
            $set: {
              unstaked_balance: "0",
              transactionInfo: buildTransactionInfo(txAction),
              rewards,
              staked,
              unStaked,
              withdrawn,
            },
          },
        );

        console.log(
          `Updated delegator for transaction_hash: ${tx.transaction_hash}`
        );
      }
    },
    BATCH_SIZE_FOR_STORAGE_TO_DB,
  );
}

function buildTransactionInfo(txAction) {
  return txAction.length > 0 ?
    txAction.map(t => ({
      transaction_hash: t.transaction_hash,
      args: t.args,
      method_name: t.method_name,
    })) :
    {};
}

/*async function getAllFarmPools(blockHeight = null) {
  const allPools = await findAllPools(blockHeight);
  return allPools.filter((v) => v.endsWith(".pool.near"));
}*/

/*async function updateFarms() {
  try {
    const lastFarms = await Farms.findOneAsync({}, { sort: { block_height: -1 } });
    const recentEpochByExistingTxs = findLastEpochByExistingTxs();
    if (!recentEpochByExistingTxs) {
      return;
    }

    const epochs = await Epochs.find(
      {
        blockHeight: {
          $gte: lastFarms ? lastFarms.block_height : FARM_FIRST_EPOCH_HEIGHT,
          $lte: recentEpochByExistingTxs,
        },
      },
      { sort: { blockHeight: 1 } }
    ).fetchAsync();
    console.log("Updating farms collection");
    for (let i = 0; i < epochs.length; i++) {
      const fromBlockHeight = epochs[i].blockHeight;
      let { toBlockHeight, timestamp } = findNextEpochBlockHeight(i, epochs);
      console.log(`updateFarms: ${fromBlockHeight}`);
      await updateFarmsAndFarmRewards(
        fromBlockHeight,
        toBlockHeight,
        timestamp
      );

      if (MAX_BLOCK_HEIGHT && fromBlockHeight >= Number(MAX_BLOCK_HEIGHT)) {
        break;
      }
    }

    console.log("Farm collection updated");
  } catch (e) {
    console.log(e);
  }
}*/

/*async function updateFarmsAndFarmRewards(
  fromBlockHeight,
  toBlockHeight,
  timestamp
) {
  // const allFarmPools = await getAllFarmPools(toBlockHeight);
  const allFarmPools = await getAllFarmPools();
  console.log(allFarmPools);
  if (allFarmPools.length === 0) {
    throw new Error("Too little data to updating.");
  }

  for (const pool of allFarmPools) {
    let farms = await getFarmsByBlockId(pool, toBlockHeight);

    for (const farm of farms) {
      // defaults
      let decimals = 18;
      let symbol = null;
      let icon = null;
      if (farm.token_id) {
        const token = await providerQuery(
          "call_function",
          farm.token_id,
          "ft_metadata",
          "e30=",
          toBlockHeight ? toBlockHeight : await getLastBlockHeight(),
          "{}"
        );
        if (token) {
          decimals = token.decimals ? token.decimals : decimals;
          symbol = token.symbol;
          icon = token.icon;
        }
      }

      await Farms.updateAsync(
        { block_height: fromBlockHeight, pool_id: pool, farm_id: farm.farm_id },
        {
          block_height: fromBlockHeight,
          pool_id: pool,
          farm_id: farm.farm_id,
          name: farm.name,
          token_id: farm.token_id,
          amount: farm.amount,
          start_date: farm.start_date,
          end_date: farm.end_date,
          active: farm.active,
          decimals: decimals,
          symbol: symbol,
          icon: icon,
        },
        { upsert: true }
      );

      await updateFarmRewards(
        fromBlockHeight,
        toBlockHeight,
        timestamp,
        pool,
        farm,
        decimals
      );
    }
  }
}*/

/*async function getOnePageFarms(
  poolId,
  fromIndex = 0,
  limit = 100,
  blockId = null
) {
  return await providerQuery(
    "call_function",
    poolId,
    "get_farms",
    Buffer.from(`{"from_index": ${fromIndex}, "limit": ${limit}}`).toString(
      "base64"
    ),
    blockId ? blockId : await getLastBlockHeight(),
    "[]"
  );
}*/

/*async function getFarmsByBlockId(poolId, blockId = null) {
  try {
    let result = [];
    let fromIndex = 0;
    let limit = 100;
    let delegators = await getOnePageFarms(poolId, fromIndex, limit, blockId);
    while (delegators.length > 0) {
      Array.prototype.push.apply(result, delegators);
      if (delegators.length < limit) {
        break;
      }
      fromIndex += limit;
      delegators = await getOnePageFarms(poolId, fromIndex, limit, blockId);
    }
    return result;
  } catch (e) {
    console.log(e);
    throw new Error(e.message);
  }
}*/

async function getLastBlockHeight() {
  let finalBlock = await getProvider().block({ finality: "final" });
  return finalBlock.header.height;
}

/*async function updateFarmRewards(
  fromBlockHeight,
  toBlockHeight,
  timestamp,
  pool,
  farm,
  decimals
) {
  const delegators = await getPoolDelegatorsByBlockId(pool, toBlockHeight);
  for (const delegator of delegators) {
    const reward = await providerQuery(
      "call_function",
      pool,
      "get_unclaimed_reward",
      Buffer.from(
        `{"account_id": "${delegator.account_id}", "farm_id": ${farm.farm_id}}`
      ).toString("base64"),
      toBlockHeight ? toBlockHeight : await getLastBlockHeight(),
      "0"
    );

    const txAction = await TxActions.find({
      receipt_receiver_id: pool,
      block_height: { $lt: toBlockHeight, $gte: fromBlockHeight },
      predecessor_account_id: delegator.account_id,
      method_name: "claim",
    }).fetchAsync();

    await FarmRewards.updateAsync(
      {
        pool_id: pool,
        account_id: delegator.account_id,
        farm_id: farm.farm_id,
        block_height: fromBlockHeight,
      },
      {
        pool_id: pool,
        account_id: delegator.account_id,
        farm_id: farm.farm_id,
        block_height: fromBlockHeight,
        unclaimed_reward_balance: reward,
        transaction_info: txAction.length > 0 ? txAction : null,
        decimals,
        timestamp: timestamp ? new Date(timestamp) : new Date(),
      },
      { upsert: true }
    );
  }
}*/

// Helper function to extract amount from transaction
// Returns amount in yoctoNEAR as string
function extractAmount(txAction) {
  let amountYocto = txAction.deposit;

  if ((!amountYocto || amountYocto === "0") && txAction.args) {
    try {
      const args = typeof txAction.args === 'object'
        ? txAction.args
        : JSON.parse(txAction.args);
      amountYocto = args.amount || "0";
    } catch (e) {
      console.log("Error parsing args:", e);
      amountYocto = "0";
    }
  }

  return String(amountYocto);  // Return yoctoNEAR as string
}

/**
 * Gets transaction amount for stake_all or unstake_all methods via Indexer DB
 * @param {string} transactionHash - Transaction hash
 * @param {string} methodName - Method name (stake_all or unstake_all)
 * @returns {Promise<string>} Amount in yoctoNEAR as string
 */
async function getTransactionAmount(transactionHash, methodName) {
  console.log(`Fetching amount for ${methodName} tx: ${transactionHash}`);

  const storedTx = await TxActions.findOneAsync({
    transaction_hash: transactionHash,
    method_name: methodName,
  });

  if (storedTx?.amount) {
    return storedTx.amount;
  }

  const receipts = await findTransactionReceiptsByHashFromIndexerDb(transactionHash, methodName);

  if (receipts.length > 0 && receipts[0].amount) {
    return receipts[0].amount;
  }

  return "0";
}

const updateStakingStatsHourly = async () => {
  try {
    console.log("Update Staking Stats Hourly:");

    // 1. Calculate PREVIOUS hour window (the hour that just completed)
    const now = new Date();
    const previousHourStart = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), now.getUTCHours() - 1, 0, 0, 0)
    );
    const previousHourEnd = new Date(previousHourStart.getTime() + 3600000);

    console.log(`Processing hour: ${previousHourStart.toISOString()} to ${previousHourEnd.toISOString()}`);

    // 2. Convert to nanoseconds for querying block_timestamp
    // Use Decimal to maintain full nanosecond precision (avoids Number precision loss)
    const previousHourStartNano = new Decimal(previousHourStart.getTime()).times(1000000);
    const previousHourEndNano = new Decimal(previousHourEnd.getTime()).times(1000000);

    // 3. Query transactions from ns2TxActions
    const txActions = await TxActions.find({
      block_timestamp: {
        $gte: previousHourStartNano,
        $lt: previousHourEndNano
      },
      method_name: {
        $in: ['stake', 'deposit_and_stake', 'stake_all', 'unstake', 'unstake_all']
      }
    }).fetchAsync();

    // Query current ValidatorStats for totalStake
    const currentValidatorStats = await ValidatorStats.findOneAsync(
      {},
      { sort: { blockHeight: -1 }, fields: { totalValidatorsStake: 1 } }
    );
    const totalValidatorsStake = currentValidatorStats?.totalValidatorsStake || 0;

    if (txActions.length === 0) {
      // Create empty record for hour with no transactions
      await StakingStatsHourly.updateAsync(
        { hourTimestamp: previousHourStart },
        {
          hourTimestamp: previousHourStart,
          maxStakeOperation: null,
          maxUnstakeOperation: null,
          totalStakeAmount: "0",
          totalUnstakeAmount: "0",
          totalStake: totalValidatorsStake,
          processedAt: new Date(),
          epochsProcessed: []
        },
        { upsert: true }
      );
      return;
    }

    // 4. Process transactions and calculate max/totals
    let maxStake = null;
    let maxUnstake = null;
    let totalStake = BigInt(0);
    let totalUnstake = BigInt(0);
    const epochsSet = new Set();

    for (const tx of txActions) {
      try {
        epochsSet.add(tx.block_height);

        // Extract amount (yoctoNEAR string)
        let amountStr = "0";

        if (tx.method_name === 'stake_all' || tx.method_name === 'unstake_all') {
          // Use RPC to get amount
          amountStr = await getTransactionAmount(tx.transaction_hash, tx.method_name);
        } else {
          // Extract from args/deposit
          amountStr = extractAmount(tx);
        }

        const amountBigInt = BigInt(amountStr);

        const isStake = ['stake', 'deposit_and_stake', 'stake_all'].includes(tx.method_name);
        const isUnstake = ['unstake', 'unstake_all'].includes(tx.method_name);

        if (isStake) {
          totalStake += amountBigInt;

          if (!maxStake || amountBigInt > BigInt(maxStake.amount)) {
            maxStake = {
              amount: amountStr,
              accountId: tx.predecessor_account_id,
              poolId: tx.receipt_receiver_id,
              transactionHash: tx.transaction_hash,
              blockHeight: tx.block_height,
              blockTimestamp: tx.block_timestamp,
              methodName: tx.method_name
            };
          }
        }

        if (isUnstake) {
          totalUnstake += amountBigInt;

          if (!maxUnstake || amountBigInt > BigInt(maxUnstake.amount)) {
            maxUnstake = {
              amount: amountStr,
              accountId: tx.predecessor_account_id,
              poolId: tx.receipt_receiver_id,
              transactionHash: tx.transaction_hash,
              blockHeight: tx.block_height,
              blockTimestamp: tx.block_timestamp,
              methodName: tx.method_name
            };
          }
        }
      } catch (error) {
        console.log(`Error processing transaction ${tx.transaction_hash}:`, error);
      }
    }

    // 5. Upsert to collection
    await StakingStatsHourly.updateAsync(
      { hourTimestamp: previousHourStart },
      {
        hourTimestamp: previousHourStart,
        maxStakeOperation: maxStake,
        maxUnstakeOperation: maxUnstake,
        totalStakeAmount: totalStake.toString(),
        totalUnstakeAmount: totalUnstake.toString(),
        totalStake: totalValidatorsStake,
        processedAt: new Date(),
        epochsProcessed: Array.from(epochsSet)
      },
      { upsert: true }
    );

    // 6. Cleanup old data (14+ days old)
    const cutoffTime = new Date(now.getTime() - 14 * 24 * 3600000);
    const deleteResult = await StakingStatsHourly.removeAsync({
      hourTimestamp: { $lt: cutoffTime }
    });

    console.log(`Hourly stats updated. Processed ${txActions.length} transactions. Deleted ${deleteResult} old records.`);

  } catch (e) {
    console.log("Error updating staking stats hourly:", e);
  }
};

export const createAsynchronousTask = (taskName, taskSchedule, asyncFunc, cronExpression = false) => {
  const asyncFuncWrapper = async () => {
    try {
      await asyncFunc();
    } catch (e) {
      console.log(`Cron task "${taskName}" internal error:`);
      console.log(e);
    }
  }

  SyncedCron.add({
    name: taskName,
    schedule: function (parser) {
      return cronExpression ? parser.cron(taskSchedule) : parser.text(taskSchedule);
    },
    job: () => asyncFuncWrapper().then().catch(console.error),
  });
};

async function db_initialize() {
  try {
    await updateEpochs();
    await updateCoinGeckoCurrencies();
    await updateNearPriceHistorical();
    await updateHistoricalDataOfValidators();
    await updateTransactions();
    await updateDelegators();
    // await updateFarms();
  } catch (e) {
    console.log(e);
  }
}

async function db_migration() {
  try {
    console.log('Migration stage 1');
    await Delegators.updateAsync(
      { priceInfo: { $exists: true } },
      { $unset: { priceInfo: 1 } },
      { multi: true }
    );

    console.log('Migration stage 2');
    await Delegators.updateAsync(
      { "transactionInfo.block_timestamp": { $exists: true } },
      {
        $unset: {
          "transactionInfo.$[].block_timestamp": 1,
          "transactionInfo.$[].block_height": 1,
          "transactionInfo.$[].signer_id": 1,
          "transactionInfo.$[].receiver_id": 1,
          "transactionInfo.$[].receipt_receiver_id": 1,
          "transactionInfo.$[].predecessor_account_id": 1,
          "transactionInfo.$[].account_id": 1,
          "transactionInfo.$[].pool_id": 1,
          "transactionInfo.$[].method_name2": 1,
          "transactionInfo.$[].gas": 1,
          "transactionInfo.$[].deposit": 1,
        }
      },
      { multi: true }
    );

    console.log('Migration completed');
  } catch (e) {
    console.log(e);
  }
}

const updateHistoricalDataOfValidators2 = async () => {
  console.log("Update ValidatorStats and Delegators 2:");

  const initialBlock = Number(process.env.INITIAL_BLOCK) || 118295507; // Including this
  const lastBlock = Number(process.env.LAST_BLOCK) || 118684307 // Last epoch number (this will not be included)

  const epochs = await Epochs.find(
    {
      blockHeight: {
        $gte: initialBlock,
        $lte: lastBlock,
      },
    },
    { sort: { blockHeight: 1 } }
  ).fetchAsync();

  for (let i = 0; i < epochs.length - 1; i++) {
    const beginBlockHeight = epochs[i].blockHeight;
    const lastValidator = await ValidatorStats2.findOneAsync(
      {
        blockHeight: {
          $gte: initialBlock,
          $lt: lastBlock,
        },
      },
      { sort: { blockHeight: -1 } }
    );

    if (beginBlockHeight <= lastValidator?.blockHeight) {
      continue;
    }

    let endBlockHeight = epochs[i + 1].blockHeight;
    let timestamp = epochs[i + 1].timestamp;

    console.log(`updateValidatorStatsAndDelegators2: ${beginBlockHeight}`);

    let keepRunning = true
    while (keepRunning) {
      try {
        await updateValidatorStatsAndDelegators(
          beginBlockHeight,
          endBlockHeight,
          timestamp,
          true,
        );

        keepRunning = false;
      } catch (error) {
        if (!error.message.includes("Please try again in 30 seconds")) {
          throw new Error(error.message);
        }
        console.log(`restart updateValidatorStatsAndDelegators2: ${beginBlockHeight}`);
      }
    }
  }

  console.log(`Updated ${epochs.length - 1} epochs of ValidatorStats2`);
};

async function findTransactionReceiptsByHashFromIndexerDb(hash, methodName = null) {
  const pools = await findAllPools();
  const query =
    `select t.transaction_hash,
       t.tx_block_timestamp as block_timestamp,
       t.tx_block_height as block_height,
       t.transaction
     from transactions as t
     where t.transaction_hash = $1
     order by t.tx_block_timestamp`;

  const receipts = await getTransactionsFromIndexerDb(query, [hash], pools, true);

  if (receipts.transactions?.length > 0) {
    return receipts.transactions.filter(t => !methodName || t.method_name === methodName);
  }

  return [];
}

async function getTransactionsFromIndexerDb(query, params, pools, determineAmount = false) {
  const client = new Client({
    connectionString: POSTGRESQL_CONNECTION_STRING,
  });
  await client.connect();
  let dataset;

  try {
    const res = await client.query(query, params);
    dataset = res.rows;
  } catch (e) {
    console.log(e);
    throw new Error(e.message);
  } finally {
    await client.end();
  }

  const { block_timestamp: lastTimestamp } = dataset.length > 0 ? dataset[dataset.length - 1] : {};
  const transactions = [];

  dataset.forEach(resultRow => {
    const rows = parseTransaction(resultRow, pools, determineAmount);
    if (rows?.length > 0) {
      Array.prototype.push.apply(transactions, rows);
    }
  });

  return { transactions, fetched: dataset.length, last_timestamp: lastTimestamp || null };
}

async function getTransactionsByEpoch(beginTimestamp, endTimestamp) {
  try {
    const pools = await findAllPools();
    const allPools = pools.join("','");
    const query =
      `select t.transaction_hash,
              t.tx_block_timestamp as block_timestamp,
           t.tx_block_height as block_height,
           t.transaction
       from transactions as t
       inner join account_txs as at on at.transaction_hash = t.transaction_hash
       where t.tx_block_timestamp >= $1
       and t.tx_block_timestamp < $2
       and at.account_id IN (` +
      "'" +
      allPools +
      "'" +
      `)
       order by t.tx_block_timestamp`;

    return getTransactionsFromIndexerDb(
      query,
      [
        beginTimestamp.toString(),
        endTimestamp.toString()
      ],
      pools
    );

  } catch (e) {
    console.log(e);
    return { transactions: [], fetched: 0 };
  }
}

export const updateTransactions2 = async () => {
  try {
    console.log("Update transactions 2:");

    const epochs = await Epochs.find(
      {
        blockHeight: {
          $gte: Number(process.env.INITIAL_BLOCK) || 118295507, // Including this
          $lte: Number(process.env.LAST_BLOCK) || 118684307, // Last epoch number (this will not be included)
        },
      },
      { sort: { blockHeight: 1 } }
    ).fetchAsync();

    for (let i = 0; i < epochs.length - 1; i++) {
      const beginTimestamp = epochs[i].blockTimestamp;
      let endTimestamp = epochs[i + 1].blockTimestamp;
      const { transactions, fetched } = await getTransactionsByEpoch(beginTimestamp, endTimestamp);
      console.log(beginTimestamp, endTimestamp, transactions.length, fetched, transactions.length);

      for (const item of transactions) {
        await TxActions2.updateAsync(
          {
            transaction_hash: item.transaction_hash,
            method_name: item.method_name,
          },
          {
            transaction_hash: item.transaction_hash,
            block_timestamp: Decimal(item.block_timestamp),
            block_height: Number(item.block_height),
            receiver_id: item.receiver_account_id,
            receipt_receiver_id: item.receipt_receiver_account_id,
            predecessor_account_id: item.predecessor_account_id,
            account_id: item.predecessor_account_id,
            pool_id: [".poolv1.near", ".pool.near"].find((s) =>
              item.receipt_receiver_account_id.endsWith(s)
            )
              ? item.receipt_receiver_account_id
              : null,
            method_name: item.method_name ? item.method_name : "",
            deposit: new Decimal(Number(item.deposit)).toFixed(0),
            args: /^\[.+]$/.test(item.args_base64)
              ? String.fromCharCode.apply(null, JSON.parse(item.args_base64))
              : item.args_base64
                ? Buffer.from(item.args_base64, "base64").toString("utf-8")
                : "{}",
          },
          { upsert: true }
        );
      }
    }
  } catch (e) {
    console.log(e);
  }
};

async function updateDelegators2() {
  console.log("Update Delegators 2:");

  const epochs = await Epochs.find(
    {
      blockHeight: {
        $gte: Number(process.env.INITIAL_BLOCK) || 118295507, // Including this
        $lte: Number(process.env.LAST_BLOCK) || 118684307, // Last epoch number (this will not be included)
      },
    },
    { sort: { blockHeight: 1 } }
  ).fetchAsync();

  let prevEpochBlockHeight = null;
  if (epochs.length > 0) {
    let prevEpoch = await Epochs.findOneAsync(
      { blockHeight: { $lt: epochs[0].blockHeight } },
      { sort: { blockHeight: -1 } }
    );
    if (prevEpoch) {
      prevEpochBlockHeight = prevEpoch.blockHeight;
    }
  }

  for (let i = 0; i < epochs.length - 1; i++) {
    if (i > 0) {
      prevEpochBlockHeight = epochs[i - 1].blockHeight;
    }

    const fromBlockHeight = epochs[i].blockHeight;
    let toBlockHeight = epochs[i + 1].blockHeight;
    let timestamp = epochs[i + 1].timestamp;

    console.log(`updateDelegators: ${fromBlockHeight}`);
    await updateOneDelegatorsEpoch(
      fromBlockHeight,
      toBlockHeight,
      timestamp,
      prevEpochBlockHeight,
      true,
      i === 0,
    );
  }

  console.log(`Updated ${epochs.length - 1} epochs of Delegators 2`);
}

if (Meteor.isServer) {
  createAsynchronousTask("Update epochs", "every 1 minute", updateEpochs);
  createAsynchronousTask("Fetch Block", "every 1 second", updateBlocks);
  createAsynchronousTask("Update last Validators", "every 10 minute", updateLastValidators);
  createAsynchronousTask("Update Validators and Delegators", "every 15 minutes", updateHistoricalDataOfValidators);
  createAsynchronousTask("Update Transactions", "every 10 minutes", updateTransactions);
  createAsynchronousTask("The second stage of updating delegators", "every 15 minutes", updateDelegators);
  createAsynchronousTask("Update Staking Stats Hourly", "5 */1 * * *", updateStakingStatsHourly, true);
  // createAsynchronousTask("Update Farms", "every 1 day", updateFarms);

  const cronExpression1 = process.env.CRON_EXPR_FOR_STAGE_1;
  if (cronExpression1) {
    createAsynchronousTask("Update Validators and Delegators 2", cronExpression1, updateHistoricalDataOfValidators2);
  }
  const cronExpression2 = process.env.CRON_EXPR_FOR_STAGE_2;
  if (cronExpression2) {
    createAsynchronousTask("Update Transactions 2", cronExpression2, updateTransactions2);
  }
  const cronExpression3 = process.env.CRON_EXPR_FOR_STAGE_3;
  if (cronExpression3) {
    createAsynchronousTask("The second stage of updating delegators 2", cronExpression3, updateDelegators2);
  }

  // db_initialize().then();
  // db_migration().then();
}
