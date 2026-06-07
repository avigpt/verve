import express from 'express';
import morgan from 'morgan';
import { Application } from 'express';
import { handlePostResources, handleSummarize } from "../service/context";
import { createRecord } from '../db/db';

export function setupApi(app: Application) {
    app.use(express.json());
    setupLogger(app);
    setupEndpoints(app);
}

function setupLogger(app: Application) {
    app.use(morgan('[:date[web]] :method :url :status :res[content-length] :response-time ms'));
}

function setupEndpoints(app: Application) {
    /**
     * Endpoint: GET /helloworld
     * Responds with simple message.
     */
    app.get("/helloworld", (req, res) => {
        res.status(200).send("Hello from Verve backend");
    });

    /**
     * Endpoint: GET /ping
     * Responds with 200 status to ensure backend is alive
     */
    app.get("/ping", (req, res) => {
        res.status(200).send();
    });

    /** Endpoint POST /create
     * Creates entry in database for specified event type.
     */
    app.post("/create", async (req, res, next) => {
        try {
            await createRecord(req.body.sessionId, req.body.eventType);
            res.status(200).send();
        } catch (error) {
            next(error);
        }
    });

    /**
     * Endpoint: POST /resources
     * Response data provides two resources for each problem.
     */
    app.post("/resources", async (req, res, next) => {
        try {
            const results = await handlePostResources(req.body.problems, req.body.ed, req.body.sessionId);
            await createRecord(req.body.sessionId, "resource");
            res.status(200).send(results);
        } catch (error) {
            next(error);
        }
    });

    /**
     * Endpoint: POST /summarize
     * Summarizes the text of a resource page.
     */
    app.post("/summarize", async (req, res, next) => {
        try {
            const result = await handleSummarize(req.body.resourceUrl);
            await createRecord(req.body.sessionId, "summarize");
            res.status(200).send(result);
        } catch (error) {
            next(error);
        }
    });
}
