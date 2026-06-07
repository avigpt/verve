import type Config from "./dev";

const production = process.env.NODE_ENV === "production";
const CONFIG: typeof Config = production ? require("./prod").default : require("./dev").default;

export default CONFIG;