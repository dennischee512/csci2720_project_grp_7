function errorHandler(error, request, response, next) {
    console.error(error);

    const statusCode =
        response.statusCode >= 400
            ? response.statusCode
            : 500;

    const responseBody = {
        message:
            error.message ||
            "An unexpected server error occurred."
    };

    if (process.env.NODE_ENV !== "production") {
        responseBody.stack = error.stack;
    }

    response
        .status(statusCode)
        .json(responseBody);
}

module.exports = errorHandler;