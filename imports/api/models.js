import { Mongo } from "meteor/mongo";
import { Meteor } from "meteor/meteor";

export const Epochs = new Mongo.Collection("ns2Epochs");
export const Blocks = new Mongo.Collection("ns2Blocks");
export const LastValidators = new Mongo.Collection("ns2LastValidators");
export const ValidatorStats = new Mongo.Collection("ns2ValidatorStats");
export const TxActions = new Mongo.Collection("ns2TxActions");
export const Delegators = new Mongo.Collection("ns2Delegators");
export const NearPriceHistorical = new Mongo.Collection(
  "ns2NearPriceHistorical"
);
export const NearPrice = new Mongo.Collection("ns2NearPrice");
export const CoinGeckoCurrencies = new Mongo.Collection(
  "ns2CoinGeckoCurrencies"
);
// export const FarmRewards = new Mongo.Collection("ns2FarmRewards");
// export const Farms = new Mongo.Collection("ns2Farms");
export const FungibleTokens = new Mongo.Collection("ns2FungibleTokens");
// Temporary collections, will be deleted later
export const ValidatorStats2 = new Mongo.Collection("ns2ValidatorStats2");
export const TxActions2 = new Mongo.Collection("ns2TxActions2");
export const Delegators2 = new Mongo.Collection("ns2Delegators2");
export const StakingStatsHourly = new Mongo.Collection("ns2StakingStatsHourly");

// Only front-end collections
export const ValidatorPools = new Mongo.Collection("ValidatorPools");
export const DelegatorTotals = new Mongo.Collection("DelegatorTotals");
export const DelegatorsPage = new Mongo.Collection("DelegatorsPage");
export const DelegatorsAggregationYear = new Mongo.Collection(
  "DelegatorsAggregationYear"
);
export const DelegatorsAggregationMonth = new Mongo.Collection(
  "DelegatorsAggregationMonth"
);
export const DelegatorsAggregationYearSummary = new Mongo.Collection(
  "DelegatorsAggregationYearSummary"
);
export const DelegatorsAggregationMonthSummary = new Mongo.Collection(
  "DelegatorsAggregationMonthSummary"
);
export const DelegatorsPool = new Mongo.Collection("DelegatorsPool");
// export const LastFarms = new Mongo.Collection("LastFarms");
export const FTAccountBalances = new Mongo.Collection("FTAccountBalances");
export const ValidatorsDetails = new Mongo.Collection("ValidatorsDetails");

if (Meteor.isServer) {
  Meteor.startup(async () => {
    await Epochs.createIndexAsync(
      { blockHeight: 1 },
      { name: "blockHeight", unique: true }
    );
    await Epochs.createIndexAsync({ blockTimestamp: 1 });
    await Epochs.createIndexAsync({ epoch_id: 1 });
    await Blocks.createIndexAsync({ blockHeight: 1 });
    await Blocks.createIndexAsync({ hash: 1 });
    await Blocks.createIndexAsync({ epochBlockHeight: 1 });
    await Blocks.createIndexAsync({ epoch_timestamp: 1 });
    await Blocks.createIndexAsync({ timestamp_nanosec: 1 });
    await LastValidators.createIndexAsync({ blockHeight: 1 });
    await ValidatorStats.createIndexAsync({ blockHeight: 1 });
    await ValidatorStats.createIndexAsync({ timestamp: 1 });
    await TxActions.createIndexAsync({ block_timestamp: 1 });
    await TxActions.createIndexAsync({ block_height: 1, method_name: 1, method_name2: 1 });
    await TxActions.createIndexAsync({ transaction_hash: 1 });
    await TxActions.createIndexAsync({
      receipt_receiver_id: 1,
      block_height: 1,
      predecessor_account_id: 1,
    });
    await Delegators.createIndexAsync({ blockHeight: 1 });
    await Delegators.createIndexAsync({ blockTimestamp: 1 });
    await Delegators.createIndexAsync({ account_id: 1, pool: 1, blockHeight: 1 });
    await Delegators.createIndexAsync(
      { blockHeight: -1 },
      { partialFilterExpression: { transactionInfo: { $exists: true } } }
    );
    Delegators.createIndexAsync({ account_id: 1, blockTimestamp: 1, pool: 1 }).then();

    // Temporary collections
    await ValidatorStats2.createIndexAsync({ blockHeight: 1 });
    await ValidatorStats2.createIndexAsync({ timestamp: 1 });
    await TxActions2.createIndexAsync({ block_timestamp: 1 });
    await TxActions2.createIndexAsync({ block_height: 1, method_name: 1, method_name2: 1 });
    await TxActions2.createIndexAsync({ transaction_hash: 1 });
    await TxActions2.createIndexAsync({
      receipt_receiver_id: 1,
      block_height: 1,
      predecessor_account_id: 1,
    });
    await Delegators2.createIndexAsync({ blockHeight: 1 });
    await Delegators2.createIndexAsync({ blockTimestamp: 1 });
    await Delegators2.createIndexAsync({ account_id: 1, pool: 1, blockHeight: 1 });
    await Delegators2.createIndexAsync(
      { blockHeight: -1 },
      { partialFilterExpression: { transactionInfo: { $exists: true } } }
    );

    // StakingStatsHourly indexes
    await StakingStatsHourly.createIndexAsync(
      { hourTimestamp: -1 },
      { name: "hourTimestamp_desc" }
    );
    await StakingStatsHourly.createIndexAsync(
      { processedAt: 1 },
      { name: "ttl_cleanup", expireAfterSeconds: 1209600 } // 14 days
    );

    await NearPriceHistorical.createIndexAsync({ date: 1 });
    /*await Farms.createIndexAsync({ block_height: 1, pool_id: 1, farm_id: 1 });
    await FarmRewards.createIndexAsync({
      pool_id: 1,
      account_id: 1,
      farm_id: 1,
      block_height: 1,
    });*/
    await FungibleTokens.createIndexAsync({ symbol: 1 }, { name: "symbol", unique: true });
    if (await FungibleTokens.find().countAsync() < 21) {
      await createListOfCommonTokens();
    }
    await ValidatorsDetails.createIndexAsync({
      account_id: 1,
    });
  });
}

async function createListOfCommonTokens() {
  await FungibleTokens.updateAsync(
    { symbol: "AURORA" },
    {
      symbol: "AURORA",
      token_id: "aaaaaa20d9e0e2461697782ef11675f668207961.factory.bridge.near",
      decimals: 18,
    },
    { upsert: true }
  );
  await FungibleTokens.updateAsync(
    { symbol: "USDC.e" },
    {
      symbol: "USDC.e",
      token_id: "a0b86991c6218b36c1d19d4a2e9eb0ce3606eb48.factory.bridge.near",
      decimals: 6,
    },
    { upsert: true }
  );
  await FungibleTokens.updateAsync(
    { symbol: "USDT.e" },
    {
      symbol: "USDT.e",
      token_id: "dac17f958d2ee523a2206206994597c13d831ec7.factory.bridge.near",
      decimals: 6,
    },
    { upsert: true }
  );
  await FungibleTokens.updateAsync(
    { symbol: "USN" },
    {
      symbol: "USN",
      token_id: "usn",
      decimals: 18,
    },
    { upsert: true }
  );
  await FungibleTokens.updateAsync(
    { symbol: "wNEAR" },
    {
      symbol: "wNEAR",
      token_id: "wrap.near",
      decimals: 24,
    },
    { upsert: true }
  );
  await FungibleTokens.updateAsync(
    { symbol: "DAI" },
    {
      symbol: "DAI",
      token_id: "6b175474e89094c44da98b954eedeac495271d0f.factory.bridge.near",
      decimals: 18,
    },
    { upsert: true }
  );
  await FungibleTokens.updateAsync(
    { symbol: "USDt" },
    {
      symbol: "USDt",
      token_id: "usdt.tether-token.near",
      decimals: 6,
    },
    { upsert: true }
  );
  await FungibleTokens.updateAsync(
    { symbol: "USDC" },
    {
      symbol: "USDC",
      token_id: "17208628f84f5d6ad33f0da3bbbeb27ffcb398eac501a31bd6ad2011e36133a1",
      decimals: 6,
    },
    { upsert: true }
  );
  await FungibleTokens.updateAsync(
    { symbol: "USYC" },
    {
      symbol: "USYC",
      token_id: "usyc.near",
      decimals: 6,
    },
    { upsert: true }
  );
  await FungibleTokens.updateAsync(
    { symbol: "SWEAT" },
    {
      symbol: "SWEAT",
      token_id: "token.sweat",
      decimals: 18,
    },
    { upsert: true }
  );
  await FungibleTokens.updateAsync(
    { symbol: "TruNEAR" },
    {
      symbol: "TruNEAR",
      token_id: "staker1.msig1.trufin.near",
      decimals: 24,
    },
    { upsert: true }
  );
  await FungibleTokens.updateAsync(
    { symbol: "SEAT" },
    {
      symbol: "SEAT",
      token_id: "token.stlb.near",
      decimals: 5,
    },
    { upsert: true }
  );
  await FungibleTokens.updateAsync(
    { symbol: "OPN" },
    {
      symbol: "OPN",
      token_id: "opntoken.near",
      decimals: 24,
    },
    { upsert: true }
  );
  await FungibleTokens.updateAsync(
    { symbol: "WETH" },
    {
      symbol: "WETH",
      token_id: "c02aaa39b223fe8d0a0e5c4f27ead9083c756cc2.factory.bridge.near",
      decimals: 18,
    },
    { upsert: true }
  );
  await FungibleTokens.updateAsync(
    { symbol: "STNEAR" },
    {
      symbol: "STNEAR",
      token_id: "meta-pool.near",
      decimals: 24,
    },
    { upsert: true }
  );
  await FungibleTokens.updateAsync(
    { symbol: "LINEAR" },
    {
      symbol: "LINEAR",
      token_id: "linear-protocol.near",
      decimals: 24,
    },
    { upsert: true }
  );
  await FungibleTokens.updateAsync(
    { symbol: "BLACKDRAGON" },
    {
      symbol: "BLACKDRAGON",
      token_id: "blackdragon.tkn.near",
      decimals: 24,
    },
    { upsert: true }
  );
  await FungibleTokens.updateAsync(
    { symbol: "BRRR" },
    {
      symbol: "BRRR",
      token_id: "token.burrow.near",
      decimals: 18,
    },
    { upsert: true }
  );
  await FungibleTokens.updateAsync(
    { symbol: "FRAX" },
    {
      symbol: "FRAX",
      token_id: "853d955acef822db058eb8505911ed77f175b99e.factory.bridge.near",
      decimals: 18,
    },
    { upsert: true }
  );
  await FungibleTokens.updateAsync(
    { symbol: "OPN-lock" },
    {
      symbol: "OPN-lock",
      token_id: "lock-opntoken.near",
      decimals: 24,
    },
    { upsert: true }
  );
  await FungibleTokens.updateAsync(
    { symbol: "NEAR20" },
    {
      symbol: "NEAR20",
      token_id: "near20.margaritafinance.near",
      decimals: 24,
    },
    { upsert: true }
  );
}
