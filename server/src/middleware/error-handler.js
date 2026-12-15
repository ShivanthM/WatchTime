function notFoundHandler(req, res, next) {
  const error = new Error("Route not found");
  error.status = 404;
  next(error);
}

function errorHandler(error, req, res, next) {
  let status = Number.isInteger(error.status) && error.status >= 400 && error.status <= 599
    ? error.status
    : 500;
  let message = status === 500 ? "Internal server error" : error.message;

  if (error.name === "ValidationError" || error.name === "CastError") {
    status = 400;
    message = "Request validation failed";
  } else if (error.code === "UNSAFE_TARGET") {
    status = 400;
    message = error.message;
  } else if (error.code === 11000) {
    status = 409;
    message = "Resource conflict";
  }

  res.status(status).json({
    error: {
      message,
    },
  });
}

module.exports = { errorHandler, notFoundHandler };
