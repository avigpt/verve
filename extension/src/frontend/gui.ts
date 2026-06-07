import * as vscode from 'vscode';
import { Resource } from "@backend/types";
import { header, html } from './component';
import VerveAPI from '../api';


let requestedFeedback = false;
const DEFAULT_CONTENT = "<b>Live help will appear here</b>";
const REQUEST_FEEDBACK_DELAY = 10 * 60 * 1000;

let gui: vscode.WebviewPanel | null = null;


// Open gui
export function openGUIPanel(): vscode.WebviewPanel | null {
	gui = vscode.window.createWebviewPanel('verve.live-context', 'Live Resources',
		{ preserveFocus: true, viewColumn: vscode.ViewColumn.Beside },
		{ enableScripts: true });
	const webview = gui.webview;
	webview.onDidReceiveMessage(async (e) => {
		if (e.command === "summary") {
			const res = await VerveAPI.summarize(e.url);
			webview.postMessage({ id: e.id, summary: res });
		} else if (e.command === "trackClick") {
			await VerveAPI.recordEvent("urlClick");
		} else if (e.command === "feedback") {
			await VerveAPI.recordEvent(e.text);
		}
	});
	let showInfoHandle: NodeJS.Timeout | undefined;
	if (!requestedFeedback) {
		showInfoHandle = setTimeout(() => {
			vscode.window.showInformationMessage("Let us know what you think!", "Leave Feedback").then((value) => {
				if (value === "Leave Feedback") {
					vscode.env.openExternal(vscode.Uri.parse("https://forms.gle/LiiCiL77RoBTKgcd6"));
				}
			});
			requestedFeedback = true;
		}, REQUEST_FEEDBACK_DELAY);
	}
	gui.onDidDispose(() => {
		if (showInfoHandle) {
			clearTimeout(showInfoHandle);
		}
		gui = null;
	});
	gui.webview.html = DEFAULT_CONTENT;
	return gui;
}

export function isGUIOpen() {
	return gui !== null;
}

// Close gui
export function closeGUIPanel() {
	gui?.dispose();
}

// Update content on display
function updateDisplayContent(content: string): vscode.WebviewPanel | null {
	if (gui === null) {
		return null;
	}
	gui.webview.html = content;
	return gui;
}

// Display results from resource map
function renderResources(resources: Resource[]): string {
	if (resources.length === 0) {
		return DEFAULT_CONTENT;
	}
	return header() + resources.map((resource, i) => {
		return (html(i, resource));
	}).join("\n");
}

export function updateDisplayResources(resources: Resource[]): vscode.WebviewPanel | null {
	return updateDisplayContent(renderResources(resources));
}