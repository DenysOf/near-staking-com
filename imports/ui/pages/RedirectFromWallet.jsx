import React from "react";
import qs from 'query-string';


const RedirectFromWallet = () => {
    const {redirectAction, errorCode} = qs.parse(window.location.search);

    if (redirectAction) {
        window.location.href = redirectAction;
    }

    return (<></>);
}

export default RedirectFromWallet;