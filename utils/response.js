module.exports.success = (data) => ({
  statusCode: 200,
  body: JSON.stringify({
    success: true,
    data
  })
});

module.exports.error = (message = "Something went wrong") => ({
  statusCode: 500,
  body: JSON.stringify({
    success: false,
    message
  })
});
