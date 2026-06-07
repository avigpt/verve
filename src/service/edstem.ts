import axios, { Axios } from "axios";
import { Resource, ResourceSource } from "../types";

const MAX_RESOURCES = 2;
const ED_BASE_URL = "https://us.edstem.org/api/";
const ONE_HOUR = 60 * 60 * 1000;
const TWO_WEEKS = 2 * 7 * 24 * ONE_HOUR;

type EdCourse = {
    code: string,
    id: number,
};

type EdCourseList = {
    course: EdCourse & {
        status: "active" | "archived"
    }
}[];

type EdSearchThread = {
    id: number,
    // eslint-disable-next-line @typescript-eslint/naming-convention
    course_id: number,
    title: string,
    document: string,
    highlights: {
        comments: string[],
        document: string[],
        title: string[]
    }
};

type EdSearchResult = {
    threads: EdSearchThread[]
};

const edClasses: Map<string, EdCourse[] | null> = new Map();
setInterval(() => edClasses.clear(), 24 * ONE_HOUR); // reset map each day to discover new classes

const cachedResources: Map<string, Map<string, Resource[]>> = new Map();
setInterval(() => cachedResources.clear(), ONE_HOUR); // reset cache every hour to find new resources

function axiosInstance(token: string): Axios {
    return axios.create({
        headers: {
            // eslint-disable-next-line @typescript-eslint/naming-convention
            "Authorization": "Bearer " + token,
        },
        baseURL: ED_BASE_URL,
    });
}

function handleEdError(e: unknown, token: string): never {
    if (e instanceof axios.AxiosError && e.response?.data.code === "bad_token") {
        edClasses.set(token, null);
    }
    throw e;
}

function resultToResource(thread: EdSearchThread): Resource | null {
    const description = thread.highlights.comments[0] || thread.highlights.document[0];
    return description ? {
        source: ResourceSource.ED,
        title: thread.title,
        url: `https://edstem.org/us/courses/${thread.course_id}/discussion/${thread.id}`,
        description 
    } : null;
}

export async function initializeEdToken(token: string): Promise<void> {
    const classes = edClasses.get(token);
    if (classes === null) {
        throw new Error("Known invalid token");
    } else if (classes) {
        return;
    }
    try {
        const response =await axiosInstance(token).get("/user");
        const courseList: EdCourseList = response.data.courses;
        const classes = courseList.filter((course) => course.course.status === "active").map(({course: {id, code}}) => ({id, code}));
        edClasses.set(token, classes);
    } catch (e: any) {
        handleEdError(e, token);
    }
}

export async function getEdResources(token: string, query: string, classList: string[]): Promise<Resource[]> {
    const cachedResults = cachedResources.get(token)?.get(query);
    if (cachedResults) {
        return cachedResults;
    }
    const ax = axiosInstance(token);
    let classes = edClasses.get(token);
    if (classes === null) {
        throw new Error("Known invalid token");
    } else if (!classes) {
        throw new Error("Ed token not initialized");
    }
    if (classList.length > 0) {
        classes = classes.filter(({code}) => classList.some((e) => e.toLowerCase() === code.toLowerCase()));
    }
    const results = Promise.all(classes.map(({id}) => ax.get(`/courses/${id}/threads/search`, {
        params: {
            query,
            sort: "relevance",
            limit: MAX_RESOURCES,
            // eslint-disable-next-line @typescript-eslint/naming-convention
            date_from: Date.now() - TWO_WEEKS,
        }
    }).then((response) => (response.data as EdSearchResult).threads.map(resultToResource).filter((val): val is Resource => val !== null)
    ).catch((e) => handleEdError(e, token)
    )));
    return (await results).flat();
}