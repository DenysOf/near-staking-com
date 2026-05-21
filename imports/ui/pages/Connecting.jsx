import React, { useEffect, useState } from "react";
import { useTracker } from "meteor/react-meteor-data";
import { Typography, Box } from "@material-ui/core";
import { makeStyles, useTheme } from "@material-ui/core/styles";
import Dialog from "@material-ui/core/Dialog";
import DialogContent from "@material-ui/core/DialogContent";
import DialogContentText from "@material-ui/core/DialogContentText";
import ClipLoader from "react-spinners/ClipLoader";

const Connecting = () => {
  const theme = useTheme();
  const useStyles = makeStyles(() => ({
    root: {
      width: "100%",
      borderRadius: 25,
    },
    grid: {
      marginTop: 15,
    },
  }));

  const loaderOverride = {
    borderWidth: 8,
    borderColor:
      theme.palette.type === "light"
        ? "#2050E9 transparent #2050E9"
        : "#28A6ED transparent #28A6ED",
  };

  const classes = useStyles();

  const status = useTracker(() => Meteor.status().status, []);
  const [show, setShow] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setShow(true);
    }, 500);
    return () => clearTimeout(timer);
  }, []);

  const handleClose = (event) => {
    event.stopPropagation();
  };

  return (
    <>
      {status !== "connected" && show ? (
        <Dialog
          open={true}
          aria-labelledby="alert-dialog-title"
          aria-describedby="alert-dialog-description"
          className={classes.root}
        >
          <DialogContent>
            <DialogContentText id="alert-dialog-description">
              <Box display="flex" flexDirection="column" alignItems="center">
                <Typography id="modal-title" variant="h6">
                  Updating
                </Typography>
                <Typography
                  id="modal-description"
                  variant="overline"
                  style={{ textAlign: "center" }}
                >
                  We are updating data, please wait...
                </Typography>
                <ClipLoader
                  loading={true}
                  size={60}
                  cssOverride={loaderOverride}
                />
              </Box>
            </DialogContentText>
          </DialogContent>
        </Dialog>
      ) : null}
    </>
  );
};

export default Connecting;
