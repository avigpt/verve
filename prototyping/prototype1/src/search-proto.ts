/*
    Google Custome Search API with Node JS.  
    Docs: https://github.com/googleapis/google-api-nodejs-client
    Command to run file: node search-proto.js "Google Node.js" "API KEY" "CUSTOM ENGINE ID"
    */
'use strict';

import { customsearch } from '@googleapis/customsearch';
const googleSearch = customsearch("v1");

/**
 * @param {object} options Contains q, apiKey, and cx.
 * @returns Object with response data.
 */
async function search(options: {cx: string, q: string, apiKey: string}) {
  const res = await googleSearch.cse.list({
    cx: options.cx,
    q: options.q,
    auth: options.apiKey,
  });
  return res.data;
}

if (module === require.main) {
  const options = {
    q: process.argv[2],
    apiKey: process.argv[3],
    cx: process.argv[4],
  };
  search(options).catch(console.error);
}

export default {
  search
};
