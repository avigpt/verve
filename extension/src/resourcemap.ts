import { Problem, Resource } from "@backend/types";

export enum ProblemType {
    compile,
    runtime,
}

export class ResourceMap {
    compileMap: Map<string, Map<string, Resource[]>>; //URI -> diagnostic msg -> resources
    runtimeMap: Map<string, Map<string, Resource[]>>; //Terminal id -> error -> resources

    constructor() {
        this.compileMap = new Map<string, Map<string, Resource[]>>();
        this.runtimeMap = new Map<string, Map<string, Resource[]>>();
    }

    // Returns the problems that need to be queried for
    updateProblems(type: ProblemType, key: string, problems: Problem[]): Problem[] {
        const problemsToSearch: Problem[] = [];
        let mapToUpdate = this.compileMap.get(key);
        if (type === ProblemType.runtime) {
            mapToUpdate = this.runtimeMap.get(key);
        }
        if (!mapToUpdate) {
            return problems;
        }
        for (const existingProblem of mapToUpdate.keys()) {
            if (!problems.some((problem) => problem.msg === existingProblem)) {
                mapToUpdate.delete(existingProblem);
            }
        }
        for (const problem of problems) {
            if (!mapToUpdate.has(problem.msg)) {
                problemsToSearch.push(problem);
            }
        }
        return problemsToSearch;
    }

    // Adds the resources associated to the problems to the map
    addResources(type: ProblemType, keys: string[], problems: Problem[], resources: Resource[][]) {
        let mapToUpdate = this.compileMap;
        if (type === ProblemType.runtime) {
            mapToUpdate = this.runtimeMap;
        }
        for (let i = 0; i < problems.length; i++) {
            if (mapToUpdate.get(keys[i]) === undefined) {
                mapToUpdate.set(keys[i], new Map<string, Resource[]>());
            }
            mapToUpdate.get(keys[i])?.set(problems[i].msg, resources[i]);

        }
    }

    // Returns all resources in both maps
    getOrderedResources(): Resource[] { // TODO: lambda for sorting relevance, currently just returns all resources
        const resources: Resource[] = [];
        for (const mapToIterate of [this.runtimeMap, this.compileMap]) {
            for (const resourceList of mapToIterate.values()) {
                for (const resource of resourceList.values()) {
                    resources.push(...resource);
                }
            }
        }
        return resources;
    }

}