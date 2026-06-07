import type Config from "./dev";
import path from "path";
/* eslint-disable @typescript-eslint/naming-convention */
const CONFIG: typeof Config = {
    ENVIRONMENT: "production",
    PORT: 3030,
    DATABASE_PATH: path.join(process.env.HOME || ".", "database.sqlite")
};

export default CONFIG;