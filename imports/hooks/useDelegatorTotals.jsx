import {useTracker} from "meteor/react-meteor-data";
import {DelegatorTotals} from "../api/models";

export const useDelegatorTotals = (accountId, poolId) =>
    useTracker(() => {
        const totals = DelegatorTotals.find({_id: accountId + '@' + poolId}, {limit: 1}).fetch();
        const totalsReady = Session.get("delegatorTotalsReady");
        return {
            delegatorTotals: totals,
            isDelegatorTotalsReady: totalsReady
        };
    }, []);