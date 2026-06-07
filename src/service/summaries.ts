import { Configuration, OpenAIApi } from 'openai';
import { OPEN_AI_API_SECRETS } from '../secrets';

const PROMPT = `I will provide a URL. 
If the page is a Q&A forum like StackOverflow, 
provide a summary of the best answer (the answer with the most upvotes). 
Else, provide a summary of the page. Any summaries should not be longer than four sentences.
The URL is: `;

const summaryMap: Map<string, string> = new Map(); // url -> summary

export async function generateSummary(url: string) {
  if (!summaryMap.has(url)) {
    const configuration = new Configuration({
      organization: OPEN_AI_API_SECRETS.organization,
      apiKey: OPEN_AI_API_SECRETS.apiKey,
    });
    const openai = new OpenAIApi(configuration);
    const response = await openai.createCompletion({
      model: "text-davinci-003",
      prompt: PROMPT + url,
      max_tokens: 2000,
      frequency_penalty: -0.5,
      presence_penalty: -0.5,
    });
    summaryMap.set(url, response.data.choices[0].text!.trim());
  }
  return summaryMap.get(url);
}
