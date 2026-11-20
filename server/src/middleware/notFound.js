function notFound(request, response) {
    response.status(404).json({
        message: "API endpoint not found",
        method: request.method,
        path: request.originalUrl
    });
}

module.exports = notFound;