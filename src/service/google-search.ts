/*
    Google Custom Search API with Node JS.
    Docs: https://github.com/googleapis/google-api-nodejs-client
    Command to run file in service directory: "ts-node google-search.ts"
*/
import { GOOGLE_API_SECRETS } from "../secrets";
import { customsearch, customsearch_v1 } from '@googleapis/customsearch';
const googleSearch = customsearch("v1");

const googleSearchResults: Map<string, customsearch_v1.Schema$Result[] | undefined> = new Map();

/**
 * @param {string} query search query
 * @returns response data object
 */
export async function search(query: string) {
  if (!googleSearchResults.has(query)) {
    const searchResults = (await googleSearch.cse.list({
      q: query,
      ...GOOGLE_API_SECRETS
    }));
    googleSearchResults.set(query, searchResults.data.items);
  }
  const ret = googleSearchResults.get(query);
  return ret;
}

if (module === require.main) {
  search("Verve Coffee").catch(console.error);
}
