import { EdConfiguration, Problem, Resource, ResourceSource } from "../types";
import { search } from "../service/google-search";
import { generateSummary } from "./summaries";
import { getEdResources, initializeEdToken } from "./edstem";
import { AxiosError } from "axios";
import { createRecord } from "../db/db";

const RESOURCES_PER_PROBLEM = 2;

/**
 * Merge lists of pending resources such that they resolve asynchronously
 * @param resourceList1 first list of pending resources
 * @param resourceList2 second list of pending resources
 * @returns an array of Promises that resolve to the concatenation of each list of resources
 * (element-wise to preserve association with problems)
 */
function mergeResources(resourceList1: Promise<Resource[]>[], resourceList2: Promise<Resource[]>[]): Promise<Resource[]>[] {
    return resourceList1.map((a, i) => Promise.all([a, resourceList2[i]]).then(([a, b]) => a.concat(b)));
}

/**
 * handlePostResources
 * @param problems a list of problems
 * @returns a list containing a list of resources for each problem
 */
export async function handlePostResources(problems: Problem[], ed?: EdConfiguration, sessionId?: string): Promise<Resource[][]> {
    let allResources = problems.map(async (problem: Problem) => {
        // Get resources for the current problem
        let query = problem.msg;
        if (problem.lang) {
            query = problem.lang + " " + query;
        }
        const searchResults = await search(query);
        if (!searchResults) {
            return [] as Resource[];
        }
        const problemResources: Resource[] = searchResults
            .slice(0, RESOURCES_PER_PROBLEM)
            .map((item: any) => {
                return {
                    source: ResourceSource.GOOGLE,
                    url: item.link,
                    title: item.title,
                    description: item.snippet,
                };
            });
        return problemResources;
    });
    if (ed?.apiToken) {
        try {
            await initializeEdToken(ed.apiToken);
            if (sessionId) {
                createRecord(sessionId, "newEdToken");
            }
            const edResources = problems.map((problem) => getEdResources(ed.apiToken, problem.msg, ed.classList)
            .then((results) => {
                if (sessionId && results.length > 0) {
                    createRecord(sessionId, "edResource");
                }
                return results;
            }).catch((e) => {
                console.error(e);
                return [];
            }));
            allResources = mergeResources(allResources, edResources);
        } catch (e) {
            if (e instanceof AxiosError) {
                console.error(new Error(JSON.stringify(e.response?.data)));
            } else {
                console.error(e);
            }
        }
    }
    const results = await Promise.all(allResources);
    return results;
}

/**
 * handleSummarize
 * Generates summary of page with given URL
 * @param url link to resource page
 * @returns summary of page
 */
export async function handleSummarize(url: string): Promise<string> {
    const summary = await generateSummary(url);
    if (!summary) {
        return "No summary available for this page.";
    }
    return summary;
}
