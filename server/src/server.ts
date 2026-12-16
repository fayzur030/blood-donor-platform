import "dotenv/config";
import { createApp } from "./app/app.js";

const port = Number(process.env.PORT) || 5000;
const app = createApp();

app.listen(port, () => {
  console.log(`Server is running on port ${port}`);
});
