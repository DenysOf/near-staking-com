import {useTracker} from "meteor/react-meteor-data";
import {DelegatorsPage} from "../api/models";

export const useDelegatorsPage = (accountId, poolId) =>
    useTracker(() => {
        const page = DelegatorsPage.find({_id: accountId + '@' + poolId}, {limit: 1}).fetch();
        const pageReady = Session.get("delegatorsReady");
        return {
            delegators: page,
            isDelegatorsReady: pageReady
        };
    }, []);