import * as vscode from 'vscode';
import type { Problem, Resource } from "@backend/types";
import axios, { Axios } from "axios";
import { ENVIRONMENT } from "config";
import * as https from "https";
import * as tls from "tls";
import { v4 as uuidv4 } from 'uuid';
import type { ExtensionContext } from "vscode";

const DEVELOPMENT_BASE_URL = "http://localhost:3000";
const BACKEND_RESOLUTION_URL = "https://gist.githubusercontent.com/colin-r-schultz/2540d4eeeb14967348546bb33dc34557/raw/verve-backend.txt";

function updateConfig(baseURL: string, ca?: string) {
    if (ca) {
        https.globalAgent.options.ca = tls.rootCertificates.concat([ca]);
    }
    axios.defaults.baseURL = baseURL;
}

async function testBackend(baseURL?: string, ca?: string): Promise<boolean> {
    if (!(baseURL && ca)) {
        return false;
    }
    updateConfig(baseURL, ca);
    try {
        await axios.get("/ping");
        return true;
    } catch (e) {
        console.warn(e);
        return false;
    }
}

async function resolveBackend(): Promise<[string, string]> {
    const response = await axios.get(BACKEND_RESOLUTION_URL, {
        // eslint-disable-next-line @typescript-eslint/naming-convention
        headers: { "Cache-Control": "no-cache" }
    });
    const data: string = response.data;
    const idx = data.indexOf("\n");
    const baseURL = data.substring(0, idx);
    const ca = data.substring(idx + 1);
    return [baseURL, ca];
}

async function configureAxios(context: ExtensionContext): Promise<void> {
    if (ENVIRONMENT === "development") {
        return updateConfig(DEVELOPMENT_BASE_URL);
    }
    let baseURL: string | undefined = context.globalState.get("baseURL");
    let ca: string | undefined = context.globalState.get("certificate");
    console.log(`Retrived baseURL=${baseURL} from storage`);
    if (await testBackend(baseURL, ca)) {
        console.log("URL still valid");
        return;
    }
    console.log("Finding new URL");
    [baseURL, ca] = await resolveBackend();
    console.log(`Resolved baseURL=${baseURL}`);
    context.globalState.update("baseURL", baseURL);
    context.globalState.update("certificate", ca);
    if (!(await testBackend(baseURL, ca))) {
        throw Error("Failed to connect to Verve backend");
    }
}

type EdSettings = {
    apiToken: string,
    classList: string[]
};

class VerveAPI {
    private _initialized: boolean = false;
    sessionId: string;
    edSettings?: EdSettings;

    constructor() {
        this.sessionId = uuidv4();
        this.edSettings = vscode.workspace.getConfiguration("verve").get("ed");
        vscode.workspace.onDidChangeConfiguration((e) => {
            if (e.affectsConfiguration("verve.ed")) {
                this.edSettings = vscode.workspace.getConfiguration("verve").get("ed");
            }
        });
    }

    async initialize(context: ExtensionContext) {
        await configureAxios(context);
        this._initialized = true;
    }

    async getResources(problems: Problem[]): Promise<Resource[][]> {
        return await this.makeRequest('/resources', { problems, ed: this.edSettings });
    }

    async recordEvent(eventType: string): Promise<void> {
        await this.makeRequest('/create', { eventType });
    }

    async summarize(url: any): Promise<string> {
        return await this.makeRequest('/summarize', { resourceUrl: url });
    }

    private async makeRequest(url: string, body?: any, method = "POST") {
        const response = await this.axios.request({
            method,
            url,
            data: body && {
                sessionId: this.sessionId,
                ...body
            }
        });
        return response.data;
    }

    private get axios(): Axios {
        if (!this._initialized) {
            throw Error("Using VerveAPI before initialization");
        }
        return axios;
    }
}

export default new VerveAPI();