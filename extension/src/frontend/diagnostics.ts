import { Problem, Resource } from "@backend/types";
import * as vscode from 'vscode';
import VerveAPI from '../api';
import { ProblemType, ResourceMap } from '../resourcemap';
import { updateDisplayResources } from './gui';
import axios from "axios";

const SEVERITIES = [vscode.DiagnosticSeverity.Error, vscode.DiagnosticSeverity.Warning];
const FILE_EXTENSION = /\.([a-zA-Z])+$/;
const LANGUAGES = new Map([
    [".c", "c"],
    [".cpp", "c++"],
    [".css", "css"],
    [".go", "golang"],
    [".html", "html"],
    [".java", "java"],
    [".js", "javascript"],
    [".json", "json"],
    [".md", "markdown"],
    [".php", "php"],
    [".py", "python"],
    [".sql", "sql"],
    [".swift", "swift"],
    [".ts", "typescript"],
]);

// Gathers diagnostics from the current workspace given the URI
function gatherDiagnostics(uri: vscode.Uri): vscode.Diagnostic[] {
    const diagnostics = vscode.languages.getDiagnostics(uri);
    const problemDiagnostics =  diagnostics.filter((d) => SEVERITIES.includes(d.severity)) // filter for errors and warnings
        .sort((a, b) => SEVERITIES.indexOf(a.severity) - SEVERITIES.indexOf(b.severity)); // sort errors to the top
    return problemDiagnostics;
}

// Returns array of Problems for a given file URI and the diagnostics for that file
function createProblems(diagnostics: vscode.Diagnostic[], uri: vscode.Uri): Problem[] {
    const diagnosticProblems: Problem[] = [];
    for (const d of diagnostics) {
        const prob: Problem = {msg: d.message};
        const match = uri.path.match(FILE_EXTENSION);
        if (match && LANGUAGES.has(match[0])) {
            prob.lang = LANGUAGES.get(match[0]) as string;
        }
        diagnosticProblems.push(prob);
    }
    return diagnosticProblems;
}

// Display relevant resources of problems given the URIs from the diagnostics
export async function displayDiagnostics(uris: readonly vscode.Uri[], resourceMap: ResourceMap): Promise<void> {
    const problemsToQuery: Problem[] = [];
    const uriKeys: string[] = [];
    for (const uri of uris) {
        const problemDiagnostics = gatherDiagnostics(uri);
        const diagnosticProblems: Problem[] = createProblems(problemDiagnostics, uri);
        const newProblems = resourceMap.updateProblems(ProblemType.compile, uri.toString(), diagnosticProblems);
        problemsToQuery.push(...newProblems);
        // add uriKeys to match problems
        uriKeys.length += newProblems.length;
        uriKeys.fill(uri.toString(), -newProblems.length);
    }
    if (problemsToQuery.length > 0) {
        const res = await VerveAPI.getResources(problemsToQuery);
        resourceMap.addResources(ProblemType.compile, uriKeys, problemsToQuery, res);
    }
    updateDisplayResources(resourceMap.getOrderedResources());
}
