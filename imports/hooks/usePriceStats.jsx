import {useTracker} from "meteor/react-meteor-data";
import {NearPrice} from "../api/models";

export const usePriceStats = () =>
    useTracker(() => {
        const subscription = Meteor.subscribe("NearPrice");
        const priceStats = NearPrice.findOne();
        const meteorStatus = Meteor.status();

        return {
            priceStats: priceStats,
            isLoadingPriceStats: !subscription.ready(),
            meteorStatus: meteorStatus,
        };
    }, []);