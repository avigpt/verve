import express from "express";
import fs from "fs";
import http from "http";
import https from "https";
import { setupApi } from "./api";
import CONFIG from "./config";
import db from './db/database.config';

function ready() {
    console.log("Backend ready");
}

function start() {
    console.log("Starting backend in", CONFIG.ENVIRONMENT, "mode");
    db.sync().then(() => {
        console.log('Connected to db');
    });

    const app = express();
    setupApi(app);
    let server: http.Server;
    if (CONFIG.ENVIRONMENT === "production") {
        server = https.createServer({
            cert: fs.readFileSync("./cert.pem"),
            key: fs.readFileSync("./key.pem"),
        }, app);
    } else {
        server = http.createServer(app);
    }
    server.listen(CONFIG.PORT);
    ready();
}

start();
