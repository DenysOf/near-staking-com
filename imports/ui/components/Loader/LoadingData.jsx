import React from "react";
import {
  Box,
  Dialog,
  DialogContent,
  DialogContentText,
  Typography,
  useTheme,
} from "@material-ui/core";
import { ClipLoader } from "react-spinners";

const LoadingData = () => {
  const theme = useTheme();
  const loaderOverride = {
    borderWidth: 8,
    borderColor:
      theme.palette.type === "light"
        ? "#2050E9 transparent #2050E9"
        : "#28A6ED transparent #28A6ED",
  };
  return (
    <Dialog
      open={true}
      aria-labelledby="alert-dialog-title"
      aria-describedby="alert-dialog-description"
    >
      <DialogContent>
        <DialogContentText component="div" id="alert-dialog-description">
          <Box
            display="flex"
            flexDirection="column"
            alignItems="center"
            justifyContent="center"
          >
            <Typography
              id="modal-title"
              variant="h6"
              style={{ textAlign: "center" }}
            >
              Updating, please wait...
            </Typography>
            <Typography
              id="modal-description"
              variant="overline"
              style={{ textAlign: "center" }}
            >
              we are updating the network data, please wait
            </Typography>
            <ClipLoader loading={true} cssOverride={loaderOverride} size={60} />
          </Box>
        </DialogContentText>
      </DialogContent>
    </Dialog>
  );
};

export default LoadingData;
