import basicAuth from "express-basic-auth";
import express from "express";
import { WebApp } from "meteor/webapp";

import { StakingStatsHourly, ValidatorStats } from "../models";

const BASE_URL = "/api/stake";
const apiUser = process.env.REST_API_USERNAME || "username";
const apiPassword = process.env.REST_API_PASSWORD || "password";

const users = {};
users[apiUser] = apiPassword;
const auth = basicAuth({ users });

const router = express.Router();

router.get(BASE_URL + "/recent-statistics", auth, async (req, res) => {
  try {
    // Calculate 24 hours ago
    const now = new Date();
    const twentyFourHoursAgo = new Date(now.getTime() - 24 * 3600000);

    // Query hourly stats for last 24 hours
    const hourlyStats = await StakingStatsHourly.find({
      hourTimestamp: { $gte: twentyFourHoursAgo }
    }).fetchAsync();

    if (hourlyStats.length === 0) {
      return res.status(200).json({
        maxStakeOperation: null,
        maxUnstakeOperation: null,
        totalStakeAmount24h: "0",
        totalUnstakeAmount24h: "0",
        currentEpoch: {
          totalStake: 0,
          activeValidatorCount: 0
        },
        stakeGrowth24h: null
      });
    }

    // Aggregate across all hours using BigInt
    let maxStake = null;
    let maxUnstake = null;
    let totalStake = BigInt(0);
    let totalUnstake = BigInt(0);

    hourlyStats.forEach(hourData => {
      if (hourData.maxStakeOperation) {
        const currentAmount = BigInt(hourData.maxStakeOperation.amount);
        if (!maxStake || currentAmount > BigInt(maxStake.amount)) {
          maxStake = hourData.maxStakeOperation;
        }
      }

      if (hourData.maxUnstakeOperation) {
        const currentAmount = BigInt(hourData.maxUnstakeOperation.amount);
        if (!maxUnstake || currentAmount > BigInt(maxUnstake.amount)) {
          maxUnstake = hourData.maxUnstakeOperation;
        }
      }

      totalStake += BigInt(hourData.totalStakeAmount || "0");
      totalUnstake += BigInt(hourData.totalUnstakeAmount || "0");
    });

    // Sort hourlyStats by timestamp to ensure correct ordering
    const sortedStats = hourlyStats.sort((a, b) =>
      a.hourTimestamp.getTime() - b.hourTimestamp.getTime()
    );

    // Calculate 24h stake growth
    const firstRecord = sortedStats[0];
    const lastRecord = sortedStats[sortedStats.length - 1];
    const firstTotalStake = firstRecord?.totalStake || 0;
    const lastTotalStake = lastRecord?.totalStake || 0;
    const stakeGrowth24h = firstTotalStake && lastTotalStake ? lastTotalStake - firstTotalStake : null;

    // Get current epoch metrics
    const currentEpochStats = await ValidatorStats.findOneAsync(
      {},
      { sort: { blockHeight: -1 } }
    );

    const activeValidatorCount = currentEpochStats?.validators?.filter(
      v => v.type.indexOf("current_validators") !== -1
    ).length || 0;

    const totalValidatorsStake = currentEpochStats?.totalValidatorsStake || 0;

    // Format response (all amounts in yoctoNEAR strings)
    const response = {
      maxStakeOperation: maxStake ? {
        stakerAccount: maxStake.accountId,
        poolAccount: maxStake.poolId,
        amountYocto: maxStake.amount,
        transactionHash: maxStake.transactionHash,
        blockHeight: maxStake.blockHeight,
        blockTimestamp: maxStake.blockTimestamp,
        methodName: maxStake.methodName
      } : null,

      maxUnstakeOperation: maxUnstake ? {
        stakerAccount: maxUnstake.accountId,
        poolAccount: maxUnstake.poolId,
        amountYocto: maxUnstake.amount,
        transactionHash: maxUnstake.transactionHash,
        blockHeight: maxUnstake.blockHeight,
        blockTimestamp: maxUnstake.blockTimestamp,
        methodName: maxUnstake.methodName
      } : null,

      totalStakeAmount24h: totalStake.toString(),
      totalUnstakeAmount24h: totalUnstake.toString(),

      currentEpoch: {
        totalStake: totalValidatorsStake,
        activeValidatorCount: activeValidatorCount
      },
      stakeGrowth24h
    };

    res.status(200).json(response);

  } catch (e) {
    console.error("Error in recent-statistics endpoint:", e);
    res.status(500).json({ message: e.message });
  }
});

router.get(BASE_URL + "/statistics-by-period", auth, async (req, res) => {
  try {
    const { "date-from": dateFrom, "date-to": dateTo } = req.query;

    if (!dateFrom || !dateTo) {
      return res.status(400).json({ message: "date-from and date-to query parameters are required" });
    }

    const fromDate = new Date(dateFrom);
    const toDate = new Date(dateTo);

    if (isNaN(fromDate.getTime()) || isNaN(toDate.getTime())) {
      return res.status(400).json({ message: "Invalid date format. Use ISO 8601 (e.g. 2026-02-23T01:00:00.000Z)" });
    }

    if (fromDate >= toDate) {
      return res.status(400).json({ message: "date-from must be earlier than date-to" });
    }

    const hourlyStats = await StakingStatsHourly.find({
      hourTimestamp: { $gte: fromDate, $lt: toDate }
    }).fetchAsync();

    if (hourlyStats.length === 0) {
      return res.status(200).json({
        maxStakeOperation: null,
        maxUnstakeOperation: null,
        totalStakeAmount: "0",
        totalUnstakeAmount: "0",
        currentEpoch: { totalStake: 0, activeValidatorCount: 0 },
        stakeGrowth: null
      });
    }

    let maxStake = null;
    let maxUnstake = null;
    let totalStake = BigInt(0);
    let totalUnstake = BigInt(0);

    hourlyStats.forEach(hourData => {
      if (hourData.maxStakeOperation) {
        const currentAmount = BigInt(hourData.maxStakeOperation.amount);
        if (!maxStake || currentAmount > BigInt(maxStake.amount)) {
          maxStake = hourData.maxStakeOperation;
        }
      }
      if (hourData.maxUnstakeOperation) {
        const currentAmount = BigInt(hourData.maxUnstakeOperation.amount);
        if (!maxUnstake || currentAmount > BigInt(maxUnstake.amount)) {
          maxUnstake = hourData.maxUnstakeOperation;
        }
      }
      totalStake += BigInt(hourData.totalStakeAmount || "0");
      totalUnstake += BigInt(hourData.totalUnstakeAmount || "0");
    });

    const sortedStats = hourlyStats.sort((a, b) =>
      a.hourTimestamp.getTime() - b.hourTimestamp.getTime()
    );
    const firstTotalStake = sortedStats[0]?.totalStake || 0;
    const lastTotalStake = sortedStats[sortedStats.length - 1]?.totalStake || 0;
    const stakeGrowth = firstTotalStake && lastTotalStake ? lastTotalStake - firstTotalStake : null;

    const currentEpochStats = await ValidatorStats.findOneAsync({}, { sort: { blockHeight: -1 } });
    const activeValidatorCount = currentEpochStats?.validators?.filter(
      v => v.type.indexOf("current_validators") !== -1
    ).length || 0;
    const totalValidatorsStake = currentEpochStats?.totalValidatorsStake || 0;

    res.status(200).json({
      maxStakeOperation: maxStake ? {
        stakerAccount: maxStake.accountId,
        poolAccount: maxStake.poolId,
        amountYocto: maxStake.amount,
        transactionHash: maxStake.transactionHash,
        blockHeight: maxStake.blockHeight,
        blockTimestamp: maxStake.blockTimestamp,
        methodName: maxStake.methodName
      } : null,
      maxUnstakeOperation: maxUnstake ? {
        stakerAccount: maxUnstake.accountId,
        poolAccount: maxUnstake.poolId,
        amountYocto: maxUnstake.amount,
        transactionHash: maxUnstake.transactionHash,
        blockHeight: maxUnstake.blockHeight,
        blockTimestamp: maxUnstake.blockTimestamp,
        methodName: maxUnstake.methodName
      } : null,
      totalStakeAmount: totalStake.toString(),
      totalUnstakeAmount: totalUnstake.toString(),
      currentEpoch: { totalStake: totalValidatorsStake, activeValidatorCount },
      stakeGrowth
    });

  } catch (e) {
    console.error("Error in statistics-by-period endpoint:", e);
    res.status(500).json({ message: e.message });
  }
});

WebApp.handlers.use(router);
