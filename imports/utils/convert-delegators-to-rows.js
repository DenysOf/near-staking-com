import { Decimal } from "decimal.js";
import dateFormat from "dateformat";

const yoctoNEAR = new Decimal(1000000000000000000000000);

export const convertDelegatorsToRows = (
  items,
  currency,
  getFormattedTxsInfo,
  getFormattedAmounts,
  includePool = false
) => {
  let rows = [];

  items.filter(item => item.transactionInfo !== undefined).map((item, key) => {
    const stakedBalance = item.staked_balance ?
      new Decimal(item.staked_balance).div(yoctoNEAR).toFixed(2) :
      new Decimal(0).toFixed(2);
    const unStakedBalance = item.unstaked_balance ?
      new Decimal(item.unstaked_balance).div(yoctoNEAR).toFixed(2) :
      new Decimal(0).toFixed(2);

    let transactions = null;

    if (item.transactionInfo && item.transactionInfo.length > 0) {
      let txs = [];
      item.transactionInfo.map((tx) => {
        let transaction = {};
        let deposit = new Decimal(0);

        if (tx.args) {
          let args = typeof tx.args === 'object' ? tx.args : JSON.parse(tx.args);
          deposit = new Decimal(args.deposit ? Number(args.deposit) : (args.amount ? args.amount : 0));
        }

        transaction.transaction_hash = tx.transaction_hash;
        transaction.method_name = tx.method_name;
        transaction.amount = deposit.div(yoctoNEAR).toFixed(2);

        txs.push(transaction);
      });

      transactions = txs;
    }

    const row = {
      id: key,
      epoch: +item.blockHeight,
      epochDate: dateFormat(item.blockTimestamp, "yyyy-mm-dd HH:MM"),
      epochYear: dateFormat(item.blockTimestamp, "yyyy"),
      epochMonth: dateFormat(item.blockTimestamp, "mm"),
      epochDay: dateFormat(item.blockTimestamp, "dd"),
      account: item.account_id,
      transaction: getFormattedTxsInfo(transactions),
      transactionAmount: getFormattedAmounts(transactions),
      stakedBalance: stakedBalance,
      rewards: item.rewards,
      exchangeRate: item.priceInfo && item.priceInfo[currency] ? new Decimal(item.priceInfo[currency]).toFixed(2) : "N/A",
      rewardsFiat: item.priceInfo && item.priceInfo[currency] && item.rewards && item.rewards !== 'N/A' ?
        new Decimal(item.priceInfo[currency]).mul(new Decimal(item.rewards)).toFixed(2) : "N/A",
      unstakedBalance: unStakedBalance,
      canWithdraw: (item.unstaked_balance < 10 ? 'N/A' : (item.can_withdraw ? 'Yes' : 'No')),
    };
    if (includePool) {
      row["pool"] = item.pool;
    }
    rows.push(row);
  });

  return rows;
}
