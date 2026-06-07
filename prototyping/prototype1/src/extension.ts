/**
 * Implements main extension logic using VS Code Extension API.
 */
import * as vscode from 'vscode';
import Search from './search-proto';
import GoogleApiKeys from './keys';

const DEFAULT_CONTENT = "<b>Live help will appear here</b>";
const SEVERITIES = [vscode.DiagnosticSeverity.Error, vscode.DiagnosticSeverity.Warning];

// Type to represent a search result
interface SearchResult {
	title: string
	url: string;
	formattedUrl: string;
	description: string;
};

// Current gui panel
let gui: vscode.WebviewPanel | null = null;

// Open gui
function openGUIPanel() {
	if (gui === null) {
		gui = vscode.window.createWebviewPanel('verve.live-context', 'Live Context', 
			{ preserveFocus: true, viewColumn: vscode.ViewColumn.Beside });
		gui.onDidDispose(() => {
			gui = null;
		});
		updateDisplayContent("");
	}
}

// Sorts and filters diagnostics
function gatherDiagnostics(e?: vscode.DiagnosticChangeEvent): vscode.Diagnostic[] {
	const diagnostics = vscode.languages.getDiagnostics();
	return diagnostics.flatMap(([_, d]) => d) // flatten [uri, diagnostic] pairs into just diagnostics
		.filter((d) => SEVERITIES.includes(d.severity)) // filter for errors and warnings
		.sort((a, b) => SEVERITIES.indexOf(a.severity) - SEVERITIES.indexOf(b.severity)); // sort errors to the top
}

// Map of error message to top search result for caching
const cachedSearchResults: Map<string, SearchResult> = new Map();

// Get the top search result for a specific diagnostic and file language
async function getTopResult(diagnostic: vscode.Diagnostic): Promise<SearchResult> {
	const language = diagnostic.source;
	const msg = language + " " + diagnostic.message;
	if (!cachedSearchResults.has(msg)) {
		const results: any = await Search.search({ q: msg, cx: GoogleApiKeys.cx, apiKey: GoogleApiKeys.apiKey });
		const result: any = results.items[0];
		cachedSearchResults.set(msg, {
			title: result.title,
			url: result.link,
			formattedUrl: result.formattedUrl,
			description: result.snippet
		});
	}
	return cachedSearchResults.get(msg)!;
}

// Create html body from search results
function renderSearchResults(results: SearchResult[]): string {
	return results.map((result) => {
		return (
`<p>
<span style="font-weight: bold;">${result.title}</span><br>
<a href="${result.url}">${result.formattedUrl}</a><br>
${result.description}
</p>`
		);
	}).join("\n");
}

// Update content on display
function updateDisplayContent(content?: string) {
	if (gui === null) {
		return;
	}
	gui.webview.html = content || DEFAULT_CONTENT;
}

// Update context after diagnostics change
async function updateLiveContext(e?: vscode.DiagnosticChangeEvent) {
	const diagnostics = gatherDiagnostics(e);
	const searchResults = await Promise.all(diagnostics.map((d) => getTopResult(d)));
	const content = renderSearchResults(searchResults);
	updateDisplayContent(content);
}

// This method is called when extension is activated
export function activate(context: vscode.ExtensionContext) {
	openGUIPanel();

	const diagnosticsListener = vscode.languages.onDidChangeDiagnostics((e) => {
		updateLiveContext(e).catch(console.error);
	});

	const disposable1 = vscode.commands.registerCommand('prototype1.openPanel', () => {
		openGUIPanel();
		updateLiveContext().catch(console.error);
	});

	const disposable2 = vscode.commands.registerCommand('prototype1.refreshProblems', () => {
		updateLiveContext().catch(console.error);
	});

	// push the listeners we create for cleanup
	context.subscriptions.push(diagnosticsListener);
	context.subscriptions.push(disposable1);
	context.subscriptions.push(disposable2);
}

// This method is called when your extension is deactivated
export function deactivate() {
	gui?.dispose();
}