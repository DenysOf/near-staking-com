import {useTracker} from "meteor/react-meteor-data";
import {CoinGeckoCurrencies} from "../api/models";

export const useCoinGeckoCurrencies = () =>
    useTracker(() => {
        const subscription = Meteor.subscribe("CoinGeckoCurrencies");
        const coinGeckoCurrencies = CoinGeckoCurrencies.findOne();
        const meteorStatus = Meteor.status();

        return {
            coinGeckoCurrencies: coinGeckoCurrencies,
            isLoadingCoinGeckoCurrencies: !subscription.ready(),
            meteorStatus: meteorStatus,
        };
    }, []);