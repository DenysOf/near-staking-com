import {useTracker} from "meteor/react-meteor-data";
import {ValidatorPools} from "../api/models";

export const useValidatorPools = (account_ids) =>
    useTracker(() => {
        const subscription = Meteor.subscribe("ValidatorPools", account_ids);
        const pools = ValidatorPools.find({}, {sort: {_id: 1}}).fetch();
        const meteorStatus = Meteor.status();

        return {
            pools: pools,
            isPoolsLoading: !subscription.ready(),
            meteorStatus: meteorStatus,
        };
    }, []);