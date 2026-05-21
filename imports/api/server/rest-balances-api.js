import basicAuth from "express-basic-auth";
import { BN } from 'bn.js';
import express from "express";
import { WebApp } from "meteor/webapp";

import { FungibleTokens } from "../models";
import { findBlockByTimestamp, nearStakingPools } from "../../utils/ft_account_balances";

const BASE_URL = "/api/balances"
const apiUser = process.env.REST_API_USERNAME || "username";
const apiPassword = process.env.REST_API_PASSWORD || "password";

const users = {};
users[apiUser] = apiPassword;
const auth = basicAuth({ users });

const router = express.Router();

router.get(BASE_URL + "/tokens", auth, async (req, res) => {
  try {
    const tokens = await FungibleTokens.find({}).fetchAsync();
    res
      .status(200)
      .json(
        tokens.map(
          t => ({
            tokenId: t.token_id,
            symbol: t.symbol,
            decimals: t.decimals,
          })
        )
      );
  } catch (e) {
    res.status(500).send({ message: e.message });
  }
});

router.get(BASE_URL + "/block-by-timestamp", auth, async (req, res) => {
  try {
    const { timestamp } = req.query;
    if (!timestamp) {
      return res.status(400).send({ message: "Invalid timestamp" });
    }

    const blockTimestamp = new BN(String(timestamp));
    const blockInfo = await findBlockByTimestamp(blockTimestamp);

    if (blockInfo.block_height) {
      return res.status(200).send(
        { blockHeight: blockInfo.block_height, blockTimestamp: blockInfo.block_timestamp }
      );
    }
    res.status(400).json({ message: "Unknown block" });

  } catch (e) {
    res.status(500).send({ message: e.message });
  }
});

router.get(BASE_URL + "/staking-pools", auth, async (req, res) => {
  try {
    const { accountId, lockupAccountId } = req.query;

    if (!accountId && !lockupAccountId) {
      return res.status(400).send({ message: "accountId or lockupAccountId required" });
    }

    res.status(200).json(await nearStakingPools(accountId, lockupAccountId));

  } catch (e) {
    res.status(500).send({ message: e.message });
  }
});

WebApp.handlers.use(router);
