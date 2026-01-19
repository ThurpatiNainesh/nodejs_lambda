const { success, error } = require("../utils/response");
const userService = require("../services/userService");

module.exports.getUsers = async () => {
  try {
    const users = await userService.getAllUsers();
    return success(users);
  } catch (err) {
    return error("Failed to fetch users");
  }
};
