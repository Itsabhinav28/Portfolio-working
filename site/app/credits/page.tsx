import type { Metadata } from "next";
import { credits, profile } from "@/content/site";

export const metadata: Metadata = { title: `Credits · ${profile.fullName}` };

/* Third-party work used on the site, with the credit each licence asks for. */
export default function Credits() {
  return (
    <div className="credits mono">
      <a href="/">← Back to the site</a>
      <h1>Credits</h1>
      <ul>
        {credits.map((c) => (
          <li key={c.what}>
            {c.what} by {c.author}, licensed under{" "}
            <a href={c.licenceUrl} target="_blank" rel="noopener noreferrer">
              {c.licence}
            </a>
            .
          </li>
        ))}
      </ul>
    </div>
  );
}
