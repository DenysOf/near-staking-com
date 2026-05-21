import {
  createAsynchronousTask,
  getEpochBlockTimestamp,
  MAINNET_FIRST_EPOCH_HEIGHT, updateTransactions
} from "./near";
import { CoinGeckoCurrencies, NearPrice, NearPriceHistorical } from "../models";
import { Meteor } from "meteor/meteor";
import { CoinGeckoClient } from 'coingecko-api-v3';
import { dateUtils } from "../../utils/dateUtils";

const coinGeckoClient = new CoinGeckoClient(
  {
    timeout: 10000,
    autoRetry: true,
  },
  process.env.COINGECKO_API_KEY,
);
const moment = require('moment');

const getPrice = async () => {
  return coinGeckoClient.coinId({
    id: "near",
    localization: false,
    tickers: false,
    market_data: true,
    community_data: false,
    sparkline: false,
    developer_data: false,
  });
};

const getCoinGeckoCurrencies = async () => {
  return coinGeckoClient.simpleSupportedCurrencies();
}

const getHistoricalPriceByDate = async (date) => {
  return coinGeckoClient.coinIdHistory({ id: "near", date, localization: false });
};

export const updateNearPriceHistorical = async () => {
  try {
    let lastDate = await NearPriceHistorical.findOneAsync({}, {sort: {date: -1}});
    lastDate = new Date(lastDate ? lastDate.date :
      dateUtils.bigintToDate(await getEpochBlockTimestamp(MAINNET_FIRST_EPOCH_HEIGHT)));
    console.log('Update Near Price Historical:');

    for (let i = lastDate; i <= new Date(); i.setDate(i.getDate() + 1)) {
      let date = moment(new Date(i)).format('DD-MM-YYYY');
      let dateToStore = moment(new Date(i)).format('YYYY-MM-DD');
      console.log(date);

      const result = await getHistoricalPriceByDate(date);
      await NearPriceHistorical.updateAsync(
        {date: dateToStore},
        {
          date: dateToStore,
          price: result.market_data.current_price,
          market_cap: result.market_data.market_cap,
          total_volume: result.market_data.total_volume,
        },
        {upsert: true},
      );
    }

  } catch (e) {
    console.log(e);
  }
}

const updateNearPrice = async () => {
  const result = await getPrice();
  await NearPrice.updateAsync({}, {near_price_data: result.market_data}, {upsert: true});
}

export const updateCoinGeckoCurrencies = async () => {
  const currencies = await getCoinGeckoCurrencies();
  await CoinGeckoCurrencies.updateAsync({}, {currencies: currencies}, {upsert: true});
}

if (Meteor.isServer) {
  createAsynchronousTask('Pull Near Price', 'every 30 sec', updateNearPrice);
  createAsynchronousTask('Pull CoinGecko Currencies', 'every 1 day', updateCoinGeckoCurrencies);
  createAsynchronousTask('Pull Near Price Historical Daily', 'every 15 minutes', updateNearPriceHistorical);

  await updateCoinGeckoCurrencies();
}
