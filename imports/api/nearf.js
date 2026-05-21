import { Meteor } from "meteor/meteor";
import { check } from "meteor/check";
import { Decimal } from "meteor/mongo-decimal";
import { Random } from "meteor/random";
import { ValidatedMethod } from "meteor/mdg:validated-method";

import { checkNearAccount } from "../utils/providerQueries";
import {
  Blocks,
  CoinGeckoCurrencies,
  Delegators,
  // Farms,
  FungibleTokens,
  LastValidators,
  NearPrice,
  NearPriceHistorical,
  ValidatorsDetails,
  ValidatorStats,
} from "./models";
import { convertDelegatorsToRows } from "../utils/convert-delegators-to-rows";
import { getAccountBalances } from "../utils/ft_account_balances";

async function getDelegatorsWithNearPrices(filter, options) {
  const delegators = await Delegators.find(filter, options).fetchAsync();
  const dates = delegators
    .map(d => new Date(d.blockTimestamp).toISOString().slice(0, 10))
    .filter((value, index, array) => array.indexOf(value) === index);
  const prices = await NearPriceHistorical.find({ date: { $in: dates } }).fetchAsync();
  return delegators.map(d => {
    const priceDate = new Date(d.blockTimestamp).toISOString().slice(0, 10);
    return { ...d, priceInfo: prices.find(p => p.date === priceDate)?.price };
  });
}

if (Meteor.isServer) {
  Meteor.publish("Blocks", async function () {
    return Blocks.find({}, { sort: { blockHeight: -1 }, limit: 60 });
  });

  Meteor.publish("ValidatorStats", async function () {
    return ValidatorStats.find({}, { sort: { blockHeight: -1 }, limit: 1 });
  });

  Meteor.publish("DelegatorsPage", async function (params) {
    let self = this;
    const paramsArray = Object.values(params);
    check(paramsArray, [
      {
        account_id: String,
        pool_id: String,
        page: Match.Integer,
        page_size: Match.Integer,
        sorting: {
          field: "epoch",
          sort: Match.OneOf("desc", "asc"),
        },
        dateRange: matchDateRange(),
      },
    ]);
    for (const param of paramsArray) {
      const match = {
        account_id: { $eq: param.account_id },
        pool: { $eq: param.pool_id },
        transactionInfo: { $exists: true },
      };
      addDateRangeToFilter(match, param.dateRange);
      const rows = await getDelegatorsWithNearPrices(match, {
        sort: { blockHeight: param.sorting.sort === "asc" ? 1 : -1 },
        skip: param.page * param.page_size,
        limit: param.page_size,
      });
      self.added("DelegatorsPage", param.account_id + "@" + param.pool_id, {
        rows: rows,
        page: param.page,
        page_size: param.page_size,
        sorting: param.sorting,
      });
    }
    self.ready();
  });

  Meteor.publish("DelegatorTotals", async function (params) {
    let self = this;
    const paramsArray = Object.values(params);
    check(paramsArray, [
      {
        account_id: String,
        pool_id: String,
        dateRange: matchDateRange(),
      },
    ]);
    for (const param of paramsArray) {
      const match = {
        account_id: { $eq: param.account_id },
        pool: { $eq: param.pool_id },
        transactionInfo: { $exists: true },
      };
      addDateRangeToFilter(match, param.dateRange);
      const group = {
        _id: { account_id: "$account_id", pool: "$pool" },
        rewards: { $sum: { $toDecimal: "$rewards" } },
        staked: { $sum: { $toDecimal: "$staked" } },
        unStaked: { $sum: { $toDecimal: "$unStaked" } },
        withdrawn: { $sum: { $toDecimal: "$withdrawn" } },
        rowCount: { $sum: 1 },
      };
      const project = {
        account_id: "$_id.account_id",
        pool: "$_id.pool",
        rewards: "$rewards",
        staked: "$staked",
        unStaked: "$unStaked",
        withdrawn: "$withdrawn",
        rowCount: "$rowCount",
        _id: 0,
      };
      const rows = await Delegators.rawCollection().aggregate([
        { $match: match },
        { $group: group },
        { $project: project },
      ]).toArray();
      if (rows.length > 0) {
        self.added("DelegatorTotals", param.account_id + "@" + param.pool_id, {
          rewards: rows[0].rewards.toString(),
          staked: rows[0].staked.toString(),
          unStaked: rows[0].unStaked.toString(),
          withdrawn: rows[0].withdrawn.toString(),
          rowCount: rows[0].rowCount,
        });
      } else {
        self.added("DelegatorTotals", param.account_id + "@" + param.pool_id, {
          rewards: new Decimal(0).toFixed(2),
          staked: new Decimal(0).toFixed(2),
          unStaked: new Decimal(0).toFixed(2),
          withdrawn: new Decimal(0).toFixed(2),
          rowCount: 0,
        });
      }
    }
    self.ready();
  });

  Meteor.publish("ValidatorPools", async function (account_ids, dateRange) {
    let self = this;
    check(account_ids, Array);
    check(dateRange, matchDateRange());
    const match = { account_id: { $in: account_ids } };
    addDateRangeToFilter(match, dateRange);
    (await Delegators.rawCollection().aggregate([
      { $match: match },
      { $group: { _id: { pool: "$pool" } } },
      { $project: { pool: "$_id.pool", _id: 0 } },
    ]).toArray()).forEach(function (item) {
      self.added("ValidatorPools", item.pool, {});
    });
    self.ready();
  });

  Meteor.publish("DelegatorsAggregationYear", async function (params) {
    let self = this;
    const paramsArray = Object.values(params);
    check(paramsArray, [
      {
        account_id: String,
        pool_id: String,
        page: Match.Integer,
        page_size: Match.Integer,
        sorting: {
          field: "year",
          sort: Match.OneOf("desc", "asc"),
        },
        dateRange: matchDateRange(),
      },
    ]);
    for (const param of paramsArray) {
      const match = {
        account_id: { $eq: param.account_id },
        pool: { $eq: param.pool_id },
        transactionInfo: { $exists: true },
      };
      addDateRangeToFilter(match, param.dateRange);
      const group = {
        _id: {
          account_id: "$account_id",
          pool: "$pool",
          year: { $year: "$blockTimestamp" },
        },
        rewards: { $sum: { $toDecimal: "$rewards" } },
        staked: { $sum: { $toDecimal: "$staked" } },
        unStaked: { $sum: { $toDecimal: "$unStaked" } },
        withdrawn: { $sum: { $toDecimal: "$withdrawn" } },
        rowCount: { $sum: 1 },
      };
      const project = {
        account_id: "$_id.account_id",
        pool: "$_id.pool",
        year: "$_id.year",
        rewards: { $toString: "$rewards" },
        staked: { $toString: "$staked" },
        unStaked: { $toString: "$unStaked" },
        withdrawn: { $toString: "$withdrawn" },
        rowCount: { $toString: "$rowCount" },
        _id: 0,
      };
      const rows = await Delegators.rawCollection().aggregate([
        { $match: match },
        { $group: group },
        { $project: project },
        { $sort: { year: param.sorting.sort === "asc" ? 1 : -1 } },
        { $skip: param.page * param.page_size },
        { $limit: param.page_size },
      ]).toArray();
      for (let i = 0; i < rows.length; i++) {
        rows[i]["id"] = Random.id();
      }
      self.added(
        "DelegatorsAggregationYear",
        param.account_id + "@" + param.pool_id,
        {
          rows: rows,
          page: param.page,
          page_size: param.page_size,
          sorting: param.sorting,
        }
      );
    }
    self.ready();
  });

  Meteor.publish("DelegatorsAggregationMonth", async function (params) {
    let self = this;
    const paramsArray = Object.values(params);
    check(paramsArray, [
      {
        account_id: String,
        pool_id: String,
        page: Match.Integer,
        page_size: Match.Integer,
        sorting: {
          field: "month",
          sort: Match.OneOf("desc", "asc"),
        },
        dateRange: matchDateRange(),
      },
    ]);
    for (const param of paramsArray) {
      const match = {
        account_id: { $eq: param.account_id },
        pool: { $eq: param.pool_id },
        transactionInfo: { $exists: true },
      };
      addDateRangeToFilter(match, param.dateRange);
      const group = {
        _id: {
          account_id: "$account_id",
          pool: "$pool",
          year: { $year: "$blockTimestamp" },
          month: { $month: "$blockTimestamp" },
        },
        rewards: { $sum: { $toDecimal: "$rewards" } },
        staked: { $sum: { $toDecimal: "$staked" } },
        unStaked: { $sum: { $toDecimal: "$unStaked" } },
        withdrawn: { $sum: { $toDecimal: "$withdrawn" } },
        rowCount: { $sum: 1 },
      };
      const project = {
        account_id: "$_id.account_id",
        pool: "$_id.pool",
        year: "$_id.year",
        month: "$_id.month",
        rewards: { $toString: "$rewards" },
        staked: { $toString: "$staked" },
        unStaked: { $toString: "$unStaked" },
        withdrawn: { $toString: "$withdrawn" },
        rowCount: { $toString: "$rowCount" },
        _id: 0,
      };
      const rows = await Delegators.rawCollection().aggregate([
        { $match: match },
        { $group: group },
        { $project: project },
        {
          $sort: {
            year: param.sorting.sort === "asc" ? 1 : -1,
            month: param.sorting.sort === "asc" ? 1 : -1,
          },
        },
        { $skip: param.page * param.page_size },
        { $limit: param.page_size },
      ]).toArray();
      for (let i = 0; i < rows.length; i++) {
        rows[i]["id"] = Random.id();
      }
      self.added(
        "DelegatorsAggregationMonth",
        param.account_id + "@" + param.pool_id,
        {
          rows: rows,
          page: param.page,
          page_size: param.page_size,
          sorting: param.sorting,
        }
      );
    }
    self.ready();
  });

  Meteor.publish("DelegatorsAggregationYearSummary", async function (params) {
    let self = this;
    const paramsArray = Object.values(params);
    check(paramsArray, [
      {
        account_id: String,
        pool_id: String,
        dateRange: matchDateRange(),
      },
    ]);
    for (const param of paramsArray) {
      const match = {
        account_id: { $eq: param.account_id },
        pool: { $eq: param.pool_id },
        transactionInfo: { $exists: true },
      };
      addDateRangeToFilter(match, param.dateRange);
      const group = {
        _id: {
          account_id: "$account_id",
          pool: "$pool",
          year: { $year: "$blockTimestamp" },
        },
      };
      const project = {
        account_id: "$_id.account_id",
        pool: "$_id.pool",
        year: "$_id.year",
        _id: 0,
      };
      const group2 = {
        _id: { account_id: "$account_id", pool: "$pool" },
        rowCount: { $sum: 1 },
      };
      const project2 = {
        account_id: "$_id.account_id",
        pool: "$_id.pool",
        rowCount: "$rowCount",
        _id: 0,
      };
      const rows = await Delegators.rawCollection().aggregate([
        { $match: match },
        { $group: group },
        { $project: project },
        { $group: group2 },
        { $project: project2 },
      ]).toArray();
      if (rows.length > 0) {
        self.added(
          "DelegatorsAggregationYearSummary",
          param.account_id + "@" + param.pool_id,
          {
            rowCount: rows[0].rowCount,
          }
        );
      } else {
        self.added(
          "DelegatorsAggregationYearSummary",
          param.account_id + "@" + param.pool_id,
          {
            rowCount: 0,
          }
        );
      }
    }
    self.ready();
  });

  Meteor.publish("DelegatorsAggregationMonthSummary", async function (params) {
    let self = this;
    const paramsArray = Object.values(params);
    check(paramsArray, [
      {
        account_id: String,
        pool_id: String,
        dateRange: matchDateRange(),
      },
    ]);
    for (const param of paramsArray) {
      const match = {
        account_id: { $eq: param.account_id },
        pool: { $eq: param.pool_id },
        transactionInfo: { $exists: true },
      };
      addDateRangeToFilter(match, param.dateRange);
      const group = {
        _id: {
          account_id: "$account_id",
          pool: "$pool",
          year: { $year: "$blockTimestamp" },
          month: { $month: "$blockTimestamp" },
        },
      };
      const project = {
        account_id: "$_id.account_id",
        pool: "$_id.pool",
        year: "$_id.year",
        month: "$_id.month",
        _id: 0,
      };
      const group2 = {
        _id: { account_id: "$account_id", pool: "$pool" },
        rowCount: { $sum: 1 },
      };
      const project2 = {
        account_id: "$_id.account_id",
        pool: "$_id.pool",
        rowCount: "$rowCount",
        _id: 0,
      };
      const rows = await Delegators.rawCollection().aggregate([
        { $match: match },
        { $group: group },
        { $project: project },
        { $group: group2 },
        { $project: project2 },
      ]).toArray();
      if (rows.length > 0) {
        self.added(
          "DelegatorsAggregationMonthSummary",
          param.account_id + "@" + param.pool_id,
          {
            rowCount: rows[0].rowCount,
          }
        );
      } else {
        self.added(
          "DelegatorsAggregationMonthSummary",
          param.account_id + "@" + param.pool_id,
          {
            rowCount: 0,
          }
        );
      }
    }
    self.ready();
  });

  Meteor.publish("DelegatorsPool", async function (params) {
    let self = this;
    check(params, {
      pool: String,
      blockHeight: Number,
    });
    const rows = await Delegators.find({
      pool: params.pool,
      blockHeight: params.blockHeight,
    }).fetchAsync();
    const rowsSort = rows.sort(function (a, b) {
      return b.staked_balance - a.staked_balance;
    });
    self.added("DelegatorsPool", params.pool, { rows: rowsSort });
    self.ready();
  });

  Meteor.publish("NearPrice", async function () {
    return NearPrice.find({});
  });

  Meteor.publish("CoinGeckoCurrencies", async function () {
    return CoinGeckoCurrencies.find({});
  });

  /*Meteor.publish("LastFarms", async function () {
    let self = this;
    const lastBlock = await Farms.findOneAsync(
      {},
      { sort: { block_height: -1 }, limit: 1 }
    );
    const result = await Farms.find({ block_height: lastBlock.block_height }).fetchAsync();
    self.added("LastFarms", "farms", { farms: result });
    self.ready();
  });*/

  Meteor.publish("FungibleTokens", async function () {
    return FungibleTokens.find({});
  });

  Meteor.publish("FTAccountBalances", async function (params) {
    let self = this;
    check(params, {
      account_ids: Array,
      timestamp: Match.Maybe(String),
      symbols: Array,
    });

    const result = await getAccountBalances(
      params.account_ids,
      params.timestamp,
      params.symbols
    );
    (result || []).forEach(function (r) {
      self.added("FTAccountBalances", r.accountId, {
        id: r.accountId,
        lockupAccountId: r.lockupAccountId,
        balance: r.balance,
        liquidBalance: r.liquidBalance,
        lockedBalance: r.lockedBalance,
        lockupTerms: r.lockupTerms,
        ftBalances: r.ftBalances,
        staking: r.staking,
      });
    });

    self.ready();
  });

  Meteor.publish("ValidatorsDetails", async function () {
    return ValidatorsDetails.find({});
  });

  function getStartAndEndDate(dateRange) {
    let startDate = undefined;
    let endDate = undefined;
    if (dateRange && dateRange.startDate) {
      let d = new Date(dateRange.startDate);
      startDate = new Date(
        Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())
      );
      if (dateRange.endDate) {
        d = new Date(dateRange.endDate);
        endDate = new Date(
          Date.UTC(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999)
        );
      }
    }
    return { startDate, endDate };
  }

  function addDateRangeToFilter(match, dateRange) {
    const { startDate, endDate } = getStartAndEndDate(dateRange);
    if (startDate) {
      match["$and"] = [{ blockTimestamp: { $gte: new Date(startDate) } }];
      if (endDate) {
        match["$and"].push({ blockTimestamp: { $lte: new Date(endDate) } });
      }
    }
  }

  function matchDateRange() {
    return Match.Maybe({
      startDate: Match.Maybe(String),
      endDate: Match.Maybe(String),
    });
  }
}

export const returnApy = new ValidatedMethod({
  name: "returnApy",
  mixins: [],
  validate() {},
  async run() {
    if (Meteor.isServer) {
      const lastBlock = await Blocks.find(
        {},
        { sort: { blockHeight: -1 }, limit: 1 }
      ).fetchAsync();
      if (lastBlock.length > 0) {
        const totalSupply = lastBlock[0].total_supply;
        const validators = await LastValidators.find(
          {},
          { sort: { blockHeight: -1 }, limit: 1 }
        ).fetchAsync();
        let totalStake = 0;
        if (validators.length > 0) {
          validators[0].validators.current_validators.map((item) => {
            totalStake = new Decimal(totalStake).plus(item.stake);
          });
        }
        // 13.11.2025 update: https://gov.near.org/t/reduce-inflation-for-near-protocol/41140
        const maxInflationRate = 0.025;
        const epochLength = new Decimal(lastBlock[0].epoch_timestamp).minus(
          lastBlock[0].prev_epoch_timestamp
        );
        const epochsPerYear = new Decimal(31536000).div(
          new Decimal(epochLength).div(1e9)
        );
        const nearTreasuryReward = 0.1;
        return (
          ((totalSupply *
            ((1 + maxInflationRate) ** (1 / epochsPerYear) - 1) *
            epochsPerYear) /
            totalStake) *
          (1 - nearTreasuryReward)
        );
      }
      return 0;
    }
  },
});

Meteor.methods({
  exportDelegators: async function (account_ids) {
    check(account_ids, Array);
    let fields = [
      "Epoch",
      "Date",
      "Account",
      "Pool",
      "Operation",
      "Amount",
      "Staked Balance",
      "Rewards NEAR",
      "Rate NEAR/USD",
      "Rewards in USD",
      "Unstaked Balance",
      "Can Withdraw",
    ];

    const delegators = await getDelegatorsWithNearPrices(
      { account_id: { $in: account_ids } },
      { sort: { account_id: 1, pool: 1, blockHeight: 1 } }
    );

    const rows = convertDelegatorsToRows(
      delegators,
      "usd",
      (transactions) => {
        return transactions
          ? JSON.stringify(
              transactions.map((i) => {
                return {
                  method_name: i.method_name,
                  href:
                    "https://explorer.mainnet.near.org/transactions/" +
                    i.transaction_hash,
                };
              }),
              null,
              2
            )
          : null;
      },
      (transactions) => {
        return transactions
          ? transactions.map((i) => (i.amount > 0 ? "Ⓝ" + i.amount : "N/A"))
          : null;
      },
      true
    );

    let data = [];
    rows.forEach(function (c) {
      data.push([
        c.epoch,
        c.epochDate,
        c.account,
        c.pool,
        c.transaction,
        c.transactionAmount,
        c.stakedBalance,
        c.rewards,
        c.exchangeRate,
        c.rewardsFiat,
        c.unstakedBalance,
        c.canWithdraw,
      ]);
    });

    return { fields: fields, data: data };
  },
});

async function queryAccountInfo(accountId) {
  try {
    const response = await fetch(
      `https://api.nearblocks.io/v1/account/${accountId}`,
      { method: "GET" }
    );
    const result = await response.json();
    return {
      account_id: result?.account?.[0]?.account_id || null,
      created_at_block_timestamp: result?.account?.[0]?.created?.block_timestamp / 1000000 || null,
      created_by_transaction_hash: result?.account?.[0]?.created?.transaction_hash || null,
      deleted_at_block_timestamp: result?.account?.[0]?.deleted?.block_timestamp / 1000000 || null,
      deleted_by_transaction_hash: result?.account?.[0]?.deleted?.transaction_hash || null,
    }
  } catch (e) {
    console.log(`Error retrieving account information: ${e.message}`)
    return null;
  }
}

Meteor.methods({
  isAccountExist: async function (accountId) {
    return !!(await checkNearAccount(accountId, null, true)) ||
      await Delegators.findOneAsync({ account_id: accountId });
  },
});

Meteor.methods({
  getAccountInfo: async function (accountId) {
    const accountInfo = await queryAccountInfo(accountId);
    if (!accountInfo) {
      return null;
    }
    return {
      accountId: accountInfo.account_id,
      createdByTransactionHash:
        accountInfo.created_by_transaction_hash || undefined,
      createdAtBlockTimestamp: accountInfo.created_at_block_timestamp
        ? parseInt(accountInfo.created_at_block_timestamp)
        : undefined,
      deletedByTransactionHash:
        accountInfo.deleted_by_transaction_hash || undefined,
      deletedAtBlockTimestamp: accountInfo.deleted_at_block_timestamp
        ? parseInt(accountInfo.deleted_at_block_timestamp)
        : undefined,
    };
  },
});
