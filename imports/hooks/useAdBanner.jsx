import { useEffect } from "react";

export const useAdBanner = ({ zoneId }) => {
  useEffect(() => {
    const walletId = process.env.AD_WALLET_ID || "nearweek.near";
    const script = document.createElement("script");
    script.src = `https://api.pr3sence.xyz/request/content?zone_id=${zoneId}&walletId=${walletId}&type=js`;
    document.head.appendChild(script);
    return () => {
      document.head.removeChild(script);
    };
  });
};
