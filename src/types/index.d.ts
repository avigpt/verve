export type Problem = {
    msg: string; // problem message
    lang?: string; // file extension language
};

export const enum ResourceSource {
    GOOGLE = "google",
    ED = "ed"
}

export type Resource = {
    source: ResourceSource;
    url: string;
    title: string;
    description: string;
};

export type EdConfiguration = {
    apiToken: string,
    classList: string[]
}