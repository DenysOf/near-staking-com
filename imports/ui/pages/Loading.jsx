import React, { useEffect, useState } from "react";
import { Box, Typography, makeStyles } from "@material-ui/core";
import { useTheme } from "@material-ui/core/styles";
import Dialog from "@material-ui/core/Dialog";
import DialogContent from "@material-ui/core/DialogContent";
import DialogContentText from "@material-ui/core/DialogContentText";
import ClipLoader from "react-spinners/ClipLoader";

const Loading = () => {
  const [show, setShow] = useState(false);
  const theme = useTheme();

  useEffect(() => {
    const timer = setTimeout(() => {
      setShow(true);
    }, 50);
    return () => clearTimeout(timer);
  }, []);

  const useStyles = makeStyles((theme) => ({
    card: {
      width: "100%",
      borderRadius: 25,
    },
    grid: {
      marginTop: 15,
    },
  }));
  const classes = useStyles();

  const loaderOverride = {
    borderWidth: 8,
    borderColor:
      theme.palette.type === "light"
        ? "#2050E9 transparent #2050E9"
        : "#28A6ED transparent #28A6ED",
  };

  return (
    <>
      {show ? (
        <Dialog
          open={true}
          aria-labelledby="alert-dialog-title"
          aria-describedby="alert-dialog-description"
        >
          <DialogContent>
            <DialogContentText id="alert-dialog-description">
              <Box
                display="flex"
                flexDirection="column"
                justifyContent="center"
                alignItems="center"
              >
                <Typography align="center">Loading, please wait...</Typography>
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

export default Loading;
