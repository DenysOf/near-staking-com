import { FTAccountBalances } from "../api/models";
import { useTracker } from "meteor/react-meteor-data";

export const useAccountBalances = () =>
  useTracker(() => {
    const balances = FTAccountBalances.find({}, {sort: {id: 1}}).fetch();
    const balancesReady = Session.get("accountBalancesReady");

    return {
      balances: balances,
      isBalancesReady: balancesReady,
    };
  }, []);
