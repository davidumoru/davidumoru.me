import { JEV_API_KEY } from "astro:env/server";

const TIMEOUT = 3000;
const FLAG_AT = 0.7;

const noul = (instructions: string, yes?: string, no?: string) => ({
  type: "noul",
  instructions,
  ...(yes && no && { criteria: { true: yes, false: no } }),
});

const questions = {
  promo: noul(
    "Does `entry.message` advertise a product, service, app, channel or offer?",
    "It pitches something for people to buy, join, sign up for or use",
    "It is a greeting, a compliment, an opinion, a question, the writer mentioning their own work or site in passing, or a job, project or event invitation for the site owner",
  ),
  name: noul(
    "Is `entry.name` an advertising phrase rather than something a person would call themselves?",
    "It names goods or services for sale, such as a search keyword",
    "It is a real name, a nickname, a username, or the name of a studio or project",
  ),
  scam: noul(
    "Does `entry.message` read like the opening of a scam or a phishing attempt?",
    "It promises a stranger money, a prize, an inheritance or a romance, or asks for payment, codes or account details",
    "It is an ordinary message with nothing to gain from the reader",
  ),
  attack: noul(
    "Does the entry insult or demean a person or a group of people in earnest?",
    "It is a sincere personal attack, slur, or statement that a group is inferior",
    "It is friendly, neutral, joking, or criticism of the website or its design",
  ),
  threat: noul(
    "Does `entry.message` threaten someone or tell them to harm themselves?",
  ),
  sexual: noul(
    "Does the entry contain sexual content or a sexual proposition?",
  ),
  private: noul(
    "Does `entry.message` reveal another person's phone number or home address?",
  ),
  link: noul(
    "Judging by its words, does the address in `entry.website` belong to a gambling, adult, pharmacy, loan or sales site?",
    "The address names goods or services for sale, betting, loans, pills or adult content",
    "There is no website, or it is a personal site, portfolio, blog, studio, project or social profile",
  ),
};

interface Entry {
  name: string;
  message: string;
  website?: string;
}

// Lets the entry through if the check fails, so an outage never closes the guestbook.
export async function isFlagged(entry: Entry): Promise<boolean> {
  try {
    const res = await fetch("https://api.typesafe.ai/v1/systemone", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${JEV_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "jev-1.16.0",
        state: { entry },
        questions,
      }),
      signal: AbortSignal.timeout(TIMEOUT),
    });
    if (!res.ok) throw new Error(`Jev responded ${res.status}`);

    const { answers } = (await res.json()) as {
      answers: Record<string, { noul: number }>;
    };
    return Object.values(answers).some(({ noul }) => noul >= FLAG_AT);
  } catch (error) {
    console.error("Guestbook check failed", error);
    return false;
  }
}
