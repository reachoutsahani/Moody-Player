const imagekit = require("../config/imagekit");

const uploadFile = async (file) => {
  if (!file) throw new Error("No file provided");

  const result = await imagekit.upload({
    file: file.buffer,
    fileName: file.originalname,
  });

  return result;
};

module.exports = uploadFile;