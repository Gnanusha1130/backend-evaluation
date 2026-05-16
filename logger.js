function requestLogger(req, res, next) {
  const startTime = Date.now();

  res.on("finish", function () {
    const responseTime = Date.now() - startTime;
    console.log(
      `[${new Date().toLocaleString()}] ${req.method} ${req.originalUrl} - ${res.statusCode} - ${responseTime}ms`
    );
  });

  next();
}

module.exports = requestLogger;
