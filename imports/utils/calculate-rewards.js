import { Decimal } from 'meteor/mongo-decimal';
import {Delegators, Delegators2} from "../api/models";

const yoctoNEAR = new Decimal(1000000000000000000000000);

export const calculateRewards = async (
  prevBlockHeight,
  accountId,
  pool,
  stakedBalance,
  unStakedBalance,
  transactionInfo,
  archive = false,
  isThisRecalculationOfFirstEpoch = false,
) => {
  let stakedBalanceNear = new Decimal(stakedBalance).div(yoctoNEAR).toFixed(2);
  let unStakedBalanceNear = new Decimal(unStakedBalance).div(yoctoNEAR).toFixed(2);

  let stakedBalancePrev = new Decimal(0).toFixed(0);
  let unStakedBalancePrev = new Decimal(0).toFixed(0);
  let isFirstEpoch = true;
  if (prevBlockHeight) {
    let delegatorPrevEpoch = await (archive && !isThisRecalculationOfFirstEpoch ?
      Delegators2 :
      Delegators
    ).findOneAsync(
      {account_id: accountId, pool: pool, blockHeight: prevBlockHeight}
    );
    if (!delegatorPrevEpoch) {
      delegatorPrevEpoch = await (archive && !isThisRecalculationOfFirstEpoch ?
        Delegators2 :
        Delegators
      ).findOneAsync(
        {account_id: accountId, pool: pool, blockHeight: {$lt: prevBlockHeight}},
        {sort: {blockHeight: -1}},
      );
    }
    if (delegatorPrevEpoch) {
      stakedBalancePrev = new Decimal(delegatorPrevEpoch.staked_balance).div(yoctoNEAR).toFixed(2);
      unStakedBalancePrev = new Decimal(delegatorPrevEpoch.unstaked_balance).div(yoctoNEAR).toFixed(2);
      isFirstEpoch = false;
    }
  }

  let staked = new Decimal(0).toFixed(2);
  let unStaked = new Decimal(0).toFixed(2);
  let withdrawn = new Decimal(0).toFixed(2);
  let isAllUnStaked = false;
  let isUnStaked = false;
  let isWithdrawn = false;
  let isAllWithdrawn = false;

  if (transactionInfo && transactionInfo.length > 0) {
    transactionInfo.map((i) => {
      let amountNear = Number(i.deposit);
      if (amountNear === 0 && i.args) {
        let args = typeof i.args === 'object' ? i.args : JSON.parse(i.args);
        amountNear = args.amount ? args.amount : 0;
      }
      const amount = new Decimal(amountNear).div(yoctoNEAR).toFixed(6);

      if (i.method_name === 'deposit_and_stake' || i.method_name === 'deposit' || i.method_name === 'stake') {
        staked = new Decimal(staked).plus(amount).toFixed(2);
      }
      if (i.method_name === 'unstake') {
        unStaked = new Decimal(unStaked).plus(amount).toFixed(2);
        isUnStaked = true;
      }
      if (i.method_name === 'unstake_all') {
        isAllUnStaked = true;
      }
      if (i.method_name === 'withdraw') {
        withdrawn = new Decimal(withdrawn).plus(amount).toFixed(2);
        isWithdrawn = true;
      }
      if (i.method_name === 'withdraw_all') {
        isAllWithdrawn = true;
      }
    });
  }

  if (isAllWithdrawn) {
    withdrawn = new Decimal(unStakedBalancePrev).toFixed(2);
  }

  if (isAllUnStaked) {
    unStaked = new Decimal(unStakedBalanceNear).minus(unStakedBalancePrev).plus(withdrawn).toFixed(2);
  }

  let rewards = new Decimal(stakedBalanceNear).minus(stakedBalancePrev).minus(staked).plus(unStaked).toFixed(2);
  if (isFirstEpoch) {
    rewards = new Decimal(0).toFixed(2);
  } else {
    rewards = removeLeftDash(rewards);
  }

  return { rewards, staked, unStaked, withdrawn };
}

const removeLeftDash = (amountStr) => {
  return amountStr.substring(0, 1) === '-' ? amountStr.replace(/-/g, '') : amountStr;
}
