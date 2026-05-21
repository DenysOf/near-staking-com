import React from "react";
import Dialog from "@material-ui/core/Dialog";
import { makeStyles} from "@material-ui/core/styles";
import DialogContent from "@material-ui/core/DialogContent";
import DialogContentText from "@material-ui/core/DialogContentText";
import { Box, Typography, Button } from "@material-ui/core";
import qs from 'query-string';

const getRoute = {
  callbackUrl: (params) => `${window.location.origin}/redirect-from-wallet?${qs.stringify(params)}`,
};


const ConnectWallet = ({show, handleClose}) => {
  const redirectAction = window.location.pathname;

  const useStyles = makeStyles((theme)=>({
      button: {
          padding: "8px 25px",
          border: 0,
          color: "#fff",
          "& :hover": {
              color: theme.palette.type === "light" ? "#646464" : "#fff",
          },
          backgroundColor:
              theme.palette.type === "light"
                  ? theme.palette.primary.light
                  : theme.palette.primary.dark,
      },
      secondButton: {
          padding: "8px 25px",
          border: "1px solid",
          color:
              theme.palette.type === "light"
                  ? theme.palette.primary.light
                  : theme.palette.primary.dark,
          borderColor:
              theme.palette.type === "light"
                  ? theme.palette.primary.light
                  : theme.palette.primary.dark,
      },
  }))

  const handleSignIn =  async () =>{
      window.walletConnection.requestSignIn({
          successUrl: getRoute.callbackUrl({ redirectAction }),
          failureUrl: getRoute.callbackUrl({ redirectAction, errorCode: 'userReject' }),
      });
  }

  const handleConnectWallet = () => {
      (async () => {
          await handleSignIn();
      })();

    handleClose(false);
  }

  const classes = useStyles();

  return (
    <>
      {show && (
        <Dialog
          open={true}
          aria-labelledby="alert-dialog-title"
          aria-describedby="alert-dialog-description"
        >
          <DialogContent>
            <DialogContentText id="alert-dialog-description">
              <Box display="flex" flexDirection="column" alignItems="center">
                <Typography id="modal-title" variant="h6">
                  You are not logged in
                </Typography>
                <Typography id="modal-description" variant="overline">
                  Please connect to the wallet...
                </Typography>
              </Box>
            </DialogContentText>
              <Box display="flex" alignItems="center" justifyContent="space-between">
                  <Button variant="outlined" onClick={()=>handleClose(false)} className={classes.secondButton}>Cancel</Button>
                  <Button variant="contained" onClick={handleConnectWallet} className={classes.button} disableElevation>Connect</Button>
              </Box>
          </DialogContent>
        </Dialog>
      )}
    </>
  );
};

export default ConnectWallet;