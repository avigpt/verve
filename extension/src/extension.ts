// The module 'vscode' contains the VS Code extensibility API
// Import the module and reference it with the alias vscode in your code below
import * as vscode from 'vscode';
import { displayDiagnostics } from './frontend/diagnostics';
import { closeGUIPanel, isGUIOpen, openGUIPanel } from './frontend/gui';
import { ResourceMap } from './resourcemap';
import { createTerminal, registerTerminalListener } from './terminal';
import { ENVIRONMENT } from 'config';
import VerveAPI from "./api";

const resourceMap = new ResourceMap();

const getConfig = () => vscode.workspace.getConfiguration("verve");

async function requestEdToken(config: vscode.WorkspaceConfiguration, context: vscode.ExtensionContext) {
	if (!config.get<string>("ed.apiToken") && !context.globalState.get("ignoreMissingEdToken")) {
		const response = await vscode.window.showInformationMessage("Link your Ed account to see results from your class forums", "Yes", "No", "Don't ask again");
		if (response === "Yes") {
			vscode.commands.executeCommand("workbench.action.openSettings", 'verve.ed.apiToken');
		} else if (response === "Don't ask again") {
			context.globalState.update("ignoreMissingEdToken", true);
		}
	}
}

export async function activate(context: vscode.ExtensionContext) {

	// Use the console to output diagnostic information (console.log) and errors (console.error)
	// This line of code will only be executed once when your extension is activated
	console.log("Verve running in", ENVIRONMENT, "mode");
	const config = getConfig();
	await VerveAPI.initialize(context);
	await VerveAPI.recordEvent("create");
	context.subscriptions.push(vscode.commands.registerCommand("verve.openTerminal", () => createTerminal(resourceMap)));
	context.subscriptions.push(registerTerminalListener(resourceMap));
	context.subscriptions.push(vscode.commands.registerCommand("verve.openGUI", () => {
		openGUIPanel();
		const allDiagnostics = vscode.languages.getDiagnostics();
		const allURIs = allDiagnostics.map(([uri, _]) => uri);
		displayDiagnostics(allURIs, resourceMap);
	}));

	context.subscriptions.push(vscode.languages.onDidChangeDiagnostics((e) => {
		if (isGUIOpen()) {
			displayDiagnostics(e.uris, resourceMap);
		}
	}));
	if (config.get<boolean>("openResourcesOnStartup")) {
		openGUIPanel();
	}
	if (config.get<boolean>("openTerminalOnStartup")) {
		createTerminal(resourceMap);
	}
	requestEdToken(config, context);
}
export function deactivate() {
	console.log("deactivating");
	closeGUIPanel();
}
