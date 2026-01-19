const { success, error } = require("../utils/response");
const orderService = require("../services/orderService");

module.exports.getOrders = async () => {
  try {
    const orders = await orderService.getAllOrders();
    return success(orders);
  } catch (err) {
    return error("Failed to fetch orders");
  }
};
