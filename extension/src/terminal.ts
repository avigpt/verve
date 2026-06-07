import * as path from 'path';
import * as vscode from 'vscode';
import VerveAPI from './api';
import { updateDisplayResources } from './frontend/gui';
import { ProblemType, ResourceMap } from './resourcemap';
import type * as pty_type from 'node-pty';

// Hack from https://github.com/microsoft/node-pty/issues/582#issuecomment-1451373089
const moduleName = path.join(vscode.env.appRoot, "node_modules.asar", "node-pty");
const pty: typeof pty_type = require(moduleName);

// Regex that matches common error indicators across different languages
const ERROR_REGEX = /.*(error|exception|uncaught).*/gi;

const TERMINAL_NAME = "Verve Terminal";

let shouldSuggetVerveTerminal = true;

// Counter to give unique IDs
let terminalCounter = 0;

// Search the output for errors and add them to the ResourceMap and update the GUI
async function updateRuntimeErrors(output: string, resourceMap: ResourceMap, terminalID: string) {
    const errors = output.match(ERROR_REGEX) || [];
    const newProblems = resourceMap.updateProblems(ProblemType.runtime, terminalID, errors.map((msg) => ({ msg })));
    if (newProblems.length > 0) {
        const res = await VerveAPI.getResources(newProblems);
        const keys = Array(newProblems.length).fill(terminalID);
        resourceMap.addResources(ProblemType.runtime, keys, newProblems, res);
        VerveAPI.recordEvent("runtimeResources");
    }
    updateDisplayResources(resourceMap.getOrderedResources());
}

// Pseudoterminal that mirrors input and output to an actual terminal and scans for runtime errors
class Terminal implements vscode.Pseudoterminal {
    bufferedOutput: string = "";
    pty: pty_type.IPty;
    id: string;

    constructor(resourceMap: ResourceMap) {
        this.pty = pty.spawn(vscode.env.shell, [], {
            cwd: vscode.workspace.workspaceFolders?.at(0)?.uri.fsPath ?? "~"
        });
        this.id = `Terminal${terminalCounter++}`;
        this.pty.onData((data) => {
            this.bufferedOutput += data;
            updateRuntimeErrors(this.bufferedOutput, resourceMap, this.id);
        });
    }

    onDidWrite: vscode.Event<string> = (listener) => this.pty.onData(listener);
    onDidClose: vscode.Event<number | void> | undefined = (listener) => this.pty.onExit((e) => listener(e.exitCode));
    onDidChangeName?: vscode.Event<string> | undefined;
    open(initialDimensions: vscode.TerminalDimensions | undefined): void {
        initialDimensions && this.setDimensions(initialDimensions);
    }
    close(): void {
        this.pty.kill();
    }
    handleInput(data: string): void {
        if (data.includes("\x0d")) {
            // when return is pressed, clear the output
            this.bufferedOutput = "";
        }
        this.pty.write(data);
    }
    setDimensions(dimensions: vscode.TerminalDimensions): void {
        this.pty.resize(dimensions.columns, dimensions.rows);
    }

}

export function registerTerminalListener(resourceMap: ResourceMap): vscode.Disposable {
    return vscode.window.onDidOpenTerminal(async (terminal) => {
        if (!shouldSuggetVerveTerminal || "pty" in terminal.creationOptions || terminal.creationOptions.name) {
            return;
        }
        const response = await vscode.window.showInformationMessage("Would you like to use a Verve Terminal to help debug errors?", "No", "Yes");
        if (response === "Yes") {
            terminal.dispose();
            createTerminal(resourceMap);
        } else {
            shouldSuggetVerveTerminal = false;
        }
    });
}

// Create and show a new Verve Terminal
export function createTerminal(resourceMap: ResourceMap) {
    const term = new Terminal(resourceMap);
    vscode.window.createTerminal({
        name: TERMINAL_NAME,
        pty: term,
    }).show();
}